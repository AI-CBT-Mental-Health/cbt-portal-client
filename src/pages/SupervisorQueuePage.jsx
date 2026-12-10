/**
 * @file SupervisorQueuePage — hàng đợi yêu cầu kết nối của giám sát viên.
 *
 * ## Vì sao chỉ còn MỘT trang
 *
 * Trước đây supervisor có 3 đường vào cùng một dữ liệu `connection_requests`:
 * `/supervisor/review` (duyệt), `/supervisor/inbox` (hộp thư therapist, mở cho
 * supervisor ở chế độ chỉ đọc) và các alert `type='connection_request'` trong
 * trang triage cảnh báo. Cùng một yêu cầu hiện ở 3 nơi với 3 bộ nút khác nhau,
 * trong đó phần lớn nút trả 403 vì BE chỉ cho TVV của request tự phản hồi.
 *
 * Trang này gộp lại thành một hàng đợi 2 tab theo đúng vòng đời:
 *
 * 1. **Chờ duyệt** (`status='pending'`) — việc phải làm, kèm hồ sơ intake
 *    (bản nháp 5P, câu trả lời an toàn, nhóm tuổi) để quyết định trên cơ sở
 *    lâm sàng.
 * 2. **Tất cả** (`status='all'`) — tra cứu lịch sử, chỉ đọc (mọi trạng thái,
 *    kèm ghi chú duyệt / lý do từ chối).
 *
 * `/supervisor/review` và `/supervisor/inbox` redirect về đây để link cũ
 * không chết.
 *
 * ## Ba hành động (chỉ ở tab Chờ duyệt)
 *
 * 1. **Duyệt** (`POST /:id/supervisor-approve`) — gán bác sĩ ngay + mở chat.
 * 2. **Đề xuất bác sĩ khác** (`POST /:id/supervisor-reject` + `suggestedCounselorId`
 *    + `recommendationRunId`) — tạo yêu cầu mới `origin='supervisor'` cho
 *    client xác nhận.
 * 3. **Từ chối** (`POST /:id/supervisor-reject`) — không đề xuất ai.
 *
 * Mỗi yêu cầu chỉ duyệt một lần (server chặn qua `reviewed_at`) — nên nút
 * thao tác bị khoá sau khi xử lý.
 *
 * ## Hồ sơ đóng băng + lịch sử gợi ý AI
 *
 * `request.intake` là phiên bản intake ĐÓNG BĂNG tại thời điểm yêu cầu được
 * tạo. `request.hasNewerIntake = true` nghĩa là bệnh nhân đã nộp bản mới hơn
 * — supervisor được nhắc xem lại thay vì lặng lẽ duyệt trên hồ sơ cũ.
 *
 * Thay cho việc gọi lại xếp hạng "live", màn hình đọc lịch sử các lượt gợi ý
 * của chính yêu cầu này (`GET /:id/recommendations`): mỗi lượt gắn với một
 * `intakeVersionId`, có thứ hạng, giải thích và trạng thái đủ điều kiện của
 * từng tham vấn viên. Đề xuất thay thế cũng lấy từ lịch sử đó và gửi kèm
 * `recommendationRunId` để lưu vết.
 *
 * Ba điều tuyệt đối ở màn hình này:
 *
 * 1. **Bản nháp AI, không phải chẩn đoán.** UI luôn nói rõ điều đó.
 * 2. **Cờ khủng hoảng theo formulation + câu trả lời an toàn.**
 * 3. **Không bịa dữ liệu.** Thiếu trường nào thì hiện dấu gạch dài.
 */
import { AlertTriangle, Check, History, Inbox, MessageCircle, X } from 'lucide-react'
import { useId, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Badge,
  Button,
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
  EditorialTabBar,
  Label,
  Skeleton,
  Textarea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { formatDateTime } from '@/core/format'
import {
  explainReviewError,
  useConnectionRequestRecommendations,
  useSupervisorApprove,
  useSupervisorReject,
  useSupervisorReviewQueue,
} from '@/features/connection-requests/data/useConnectionRequests'
import { countCrisisFlags, hasCrisisFlag } from '@/features/connection-requests/domain/reviewRisk'
import { useCounselors } from '@/features/counselors/data/useCounselors'
import { FormulationDraft } from '@/features/intake/ui/FormulationDraft'

const TABS = [
  { id: 'pending', label: 'Chờ duyệt' },
  { id: 'all', label: 'Tất cả' },
]

/** Câu trả lời an toàn → nhãn tiếng Việt. Token kỹ thuật không lên UI. */
const SAFETY_LABELS = {
  no: 'Không',
  yes: 'Có',
  unsure: 'Không chắc',
}

/** Trạng thái lượt gợi ý AI → nhãn + Badge variant. */
const RUN_STATUS_META = {
  completed: { label: 'Hoàn tất', variant: 'success' },
  succeeded: { label: 'Hoàn tất', variant: 'success' },
  failed: { label: 'Thất bại', variant: 'danger' },
  error: { label: 'Thất bại', variant: 'danger' },
  pending: { label: 'Đang chạy', variant: 'warning' },
  running: { label: 'Đang chạy', variant: 'warning' },
}

/** Request status → label + shadcn Badge variant. */
const STATUS_META = {
  pending: { label: 'Chờ duyệt', variant: 'warning' },
  approved: { label: 'Đã duyệt', variant: 'success' },
  awaiting_client: { label: 'Chờ client xác nhận', variant: 'info' },
  accepted: { label: 'Đã kết nối', variant: 'success' },
  declined: { label: 'Đã từ chối', variant: 'danger' },
  cancelled: { label: 'Đã huỷ', variant: 'outline' },
  terminated: { label: 'Đã ngắt', variant: 'outline' },
}

export function SupervisorQueuePage() {
  const [tab, setTab] = useState('pending')

  // Tab "Chờ duyệt" luôn được tải: cần con số trên tab + đây là việc chính.
  // Tab "Tất cả" chỉ tải khi mở — lịch sử dài, không nên chiếm băng thông
  // ngay lần đầu vào trang.
  const pendingQueue = useSupervisorReviewQueue({ status: 'pending' })
  const allQueue = useSupervisorReviewQueue({ status: 'all', enabled: tab === 'all' })

  const active = tab === 'pending' ? pendingQueue : allQueue
  const { requests, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    active

  const pendingCount = pendingQueue.requests.length
  const crisisCount = countCrisisFlags(pendingQueue.requests)

  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 py-6 sm:py-8">
      <EditorialHero
        className="max-w-none"
        title="Hàng đợi"
        em="yêu cầu"
        description="Đọc hồ sơ đánh giá, trao đổi với bệnh nhân, rồi chọn bác sĩ phù hợp. Bệnh nhân chỉ được kết nối sau khi bạn duyệt."
      />

      <div className="ed-rise grid grid-cols-2 gap-4" style={{ animationDelay: '80ms' }}>
        <EditorialStat icon={Inbox} value={pendingCount} caption="Chờ duyệt" />
        <EditorialStat
          icon={AlertTriangle}
          value={crisisCount}
          caption="Cờ khủng hoảng"
          severity={crisisCount > 0 ? 'severe' : null}
        />
      </div>

      <EditorialSection title="Yêu cầu" animationDelay={160}>
        <EditorialTabBar
          tabs={TABS.map((t) => ({
            id: t.id,
            label: t.id === 'pending' ? `${t.label} (${pendingCount})` : t.label,
          }))}
          active={tab}
          onChange={setTab}
        />

        <div className="mt-6">
          {isLoading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Đang lấy yêu cầu">
              <Skeleton className="h-40 w-full rounded-2xl" />
              <Skeleton className="h-40 w-full rounded-2xl" />
            </div>
          ) : isError ? (
            <EditorialCallout
              tone="rose"
              role="alert"
              label="Không tải được danh sách yêu cầu"
              message="Kiểm tra kết nối rồi thử lại."
              action={
                <Button variant="destructive-tinted" size="sm" onClick={() => refetch()}>
                  Thử lại
                </Button>
              }
            />
          ) : requests.length === 0 ? (
            <EditorialEmpty
              icon={Inbox}
              eyebrow="Không có gì chờ"
              message={
                tab === 'pending'
                  ? 'Không có yêu cầu nào đang chờ duyệt.'
                  : 'Chưa có yêu cầu nào trong hệ thống.'
              }
            />
          ) : (
            /* Khung cuộn cố định: chiều cao section không phình theo số
               yêu cầu — danh sách tự cuộn trong 1 khung (ListView). */
            <EditorialRowList
              stagger={140}
              increment={60}
              scroll="Danh sách hàng đợi yêu cầu"
              onLoadMore={fetchNextPage}
              hasMore={hasNextPage}
              isLoadingMore={isFetchingNextPage}
            >
              {requests.map((r) => (
                <ReviewRow key={r.id} request={r} />
              ))}
            </EditorialRowList>
          )}
        </div>
      </EditorialSection>
    </div>
  )
}

/* ──────────── 1 yêu cầu ──────────── */
function ReviewRow({ request }) {
  const approve = useSupervisorApprove()
  const reject = useSupervisorReject()
  const { data: counselorsData } = useCounselors()
  /**
   * Lịch sử gợi ý AI của CHÍNH yêu cầu này.
   *
   * Mỗi lượt gắn với phiên bản intake đã dùng để xếp hạng, nên đây là dữ liệu
   * đúng thời điểm thay vì gọi lại xếp hạng với trạng thái hiện tại (có thể
   * đã khác hẳn lúc bệnh nhân chọn).
   */
  const { data: recommendationsData } = useConnectionRequestRecommendations(request.id, {
    enabled: Boolean(request.intake),
  })

  const reasonId = useId()
  const selectId = useId()
  const [mode, setMode] = useState(null) // null | 'reject' | 'suggest'
  const [reason, setReason] = useState('')
  /** `${runId}|${counselorId}` — gộp lượt gợi ý và người được chọn vào một value. */
  const [suggestedValue, setSuggestedValue] = useState('')

  const statusMeta = STATUS_META[request.status] ?? STATUS_META.pending
  const isActionable = request.status === 'pending'
  const busy = approve.isPending || reject.isPending

  const counselors = counselorsData?.counselors ?? []
  const counselorsById = new Map(counselors.map((c) => [c.id, c]))
  const runs = recommendationsData?.runs ?? []

  const counselorName = (counselorId, snapshot) =>
    snapshot?.fullName || snapshot?.name || counselorsById.get(counselorId)?.fullName || counselorId

  const recommendationOptions = runs.flatMap((run) =>
    (run.choices ?? [])
      .filter((rec) => rec.counselorId !== request.counselorId)
      .map((rec) => ({
        value: `${run.id}|${rec.counselorId}`,
        counselorId: rec.counselorId,
        runId: run.id,
        rank: rec.rank,
        // BE trả `eligibility: { current, reason }` tính tại thời điểm gọi.
        // Thiếu dữ liệu thì KHÔNG coi là đủ điều kiện.
        eligible: rec.eligibility?.current === true,
        explanation: rec.explanation,
        profileSnapshot: rec.profileSnapshot,
      })),
  )

  const handleApprove = async () => {
    try {
      await approve.mutateAsync({
        id: request.id,
        ...(reason.trim() ? { note: reason.trim() } : {}),
      })
      notify.success('Đã duyệt yêu cầu — bệnh nhân được kết nối')
    } catch (err) {
      notify.error(explainReviewError(err, 'approve'))
    }
  }

  const handleReject = async (withSuggestion) => {
    if (!reason.trim()) {
      notify.error('Vui lòng nhập lý do')
      return
    }
    if (withSuggestion && !suggestedValue) {
      notify.error('Vui lòng chọn bác sĩ đề xuất')
      return
    }
    const [runId, counselorId] = withSuggestion ? suggestedValue.split('|') : []
    try {
      const result = await reject.mutateAsync({
        id: request.id,
        reason: reason.trim(),
        suggestedCounselorId: withSuggestion ? counselorId : null,
        recommendationRunId: withSuggestion ? runId : null,
      })
      notify.success(
        result.suggestion
          ? 'Đã đề xuất bác sĩ khác — chờ bệnh nhân xác nhận'
          : 'Đã từ chối yêu cầu',
      )
      setMode(null)
      setReason('')
      setSuggestedValue('')
    } catch (err) {
      notify.error(explainReviewError(err, 'reject'))
    }
  }

  return (
    <EditorialRow className="block py-5">
      {/* Header — người bệnh + bác sĩ được xin */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[17px] font-semibold tracking-[-0.01em] text-slate-900">
              {request.clientName || 'Bệnh nhân'}
            </span>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            {request.origin === 'supervisor' && (
              <span className="text-xs text-slate-400">đề xuất của giám sát viên</span>
            )}
          </div>
          <p className="mt-1 text-[13px] text-slate-500">
            Xin kết nối với{' '}
            <span className="font-medium text-slate-700">
              {request.counselorName || 'Tham vấn viên'}
            </span>{' '}
            · {formatDateTime(request.createdAt)}
          </p>
        </div>

        <Button asChild variant="tinted" size="sm">
          <Link to="/supervisor/chat">
            <MessageCircle aria-hidden="true" />
            Trao đổi
          </Link>
        </Button>
      </div>

      {/* Hồ sơ đánh giá ĐÓNG BĂNG tại thời điểm tạo yêu cầu */}
      {request.intake ? (
        <IntakeDossier intake={request.intake} />
      ) : (
        <EditorialCallout
          tone="amber"
          className="mt-4"
          message="Bệnh nhân chưa hoàn tất đánh giá ban đầu. Hãy nhắc họ làm đánh giá trước khi duyệt."
        />
      )}

      {request.hasNewerIntake ? (
        <EditorialCallout
          tone="amber"
          className="mt-4"
          label="Bệnh nhân đã nộp đánh giá mới hơn"
          message="Hồ sơ bên trên là bản đóng băng lúc yêu cầu được tạo. Hãy mở hồ sơ bệnh nhân để xem bản mới nhất trước khi duyệt."
        />
      ) : null}

      {request.intake?.broadGoal && (
        <div className="mt-4">
          <div className="text-xs font-semibold text-slate-500">Mục tiêu</div>
          <p className="mt-1 text-[14px] leading-relaxed text-slate-700">
            {request.intake.broadGoal}
          </p>
        </div>
      )}

      {request.message && (
        <blockquote className="mt-3 text-[14px] leading-relaxed text-slate-600">
          &ldquo;{request.message}&rdquo;
        </blockquote>
      )}

      {request.reviewNote && !isActionable && (
        <p className="mt-3 text-[13px] text-slate-600">
          <span className="font-semibold text-slate-700">Ghi chú:</span> {request.reviewNote}
        </p>
      )}

      {isActionable ? (
        <RecommendationHistory
          runs={runs}
          counselorName={counselorName}
          selectedCounselorId={suggestedValue ? suggestedValue.split('|')[1] : null}
        />
      ) : null}

      {/* Hành động */}
      {isActionable && (
        <div className="mt-4">
          {mode === null && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="brand"
                size="sm"
                className="rounded-full"
                onClick={handleApprove}
                disabled={busy}
                data-testid="supervisor-review-approve"
              >
                <Check aria-hidden="true" />
                Duyệt
              </Button>
              <Button variant="tinted" size="sm" onClick={() => setMode('suggest')} disabled={busy}>
                Đề xuất bác sĩ khác
              </Button>
              <Button
                variant="destructive-tinted"
                size="sm"
                onClick={() => setMode('reject')}
                disabled={busy}
              >
                <X aria-hidden="true" />
                Từ chối
              </Button>
            </div>
          )}

          {mode !== null && (
            <div className="rounded-2xl bg-slate-900/[0.03] p-4">
              <Label htmlFor={reasonId} className="mb-2 block text-xs font-semibold text-slate-500">
                {mode === 'suggest' ? 'Đề xuất bác sĩ khác' : 'Lý do từ chối'}
              </Label>

              <Textarea
                id={reasonId}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  mode === 'suggest'
                    ? 'Vì sao bác sĩ hiện tại không phù hợp? Bệnh nhân sẽ thấy lý do này.'
                    : 'Lý do không phù hợp — bệnh nhân sẽ thấy lý do này.'
                }
              />

              {mode === 'suggest' && (
                <div className="mt-3">
                  <Label
                    htmlFor={selectId}
                    className="mb-1.5 block text-xs font-semibold text-slate-500"
                  >
                    Bác sĩ đề xuất
                  </Label>
                  <Select value={suggestedValue} onValueChange={setSuggestedValue} disabled={busy}>
                    <SelectTrigger id={selectId} data-testid="supervisor-review-suggest-select">
                      <SelectValue placeholder="Chọn bác sĩ phù hợp" />
                    </SelectTrigger>
                    <SelectContent>
                      {recommendationOptions.length > 0
                        ? recommendationOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value} className="py-2.5">
                              <span className="block font-medium">
                                {counselorName(option.counselorId, option.profileSnapshot)}
                                {option.rank ? (
                                  <span className="ml-1 font-normal text-slate-400">
                                    · Hạng {option.rank}
                                  </span>
                                ) : null}
                              </span>
                              <span className="block whitespace-normal text-xs text-slate-500">
                                {option.explanation ||
                                  (option.eligible
                                    ? 'AI đánh giá đủ điều kiện'
                                    : 'AI đánh giá chưa đủ điều kiện')}
                              </span>
                            </SelectItem>
                          ))
                        : counselors
                            .filter((c) => c.id !== request.counselorId)
                            .map((c) => (
                              <SelectItem key={c.id} value={`|${c.id}`} className="py-2.5">
                                <span className="block font-medium">{c.fullName || c.id}</span>
                                <span className="block whitespace-normal text-xs text-slate-500">
                                  {c.specialty?.length
                                    ? c.specialty.join(', ')
                                    : 'Chưa cập nhật chuyên môn'}
                                </span>
                              </SelectItem>
                            ))}
                    </SelectContent>
                  </Select>
                  {recommendationOptions.length === 0 ? (
                    <p className="mt-1.5 text-xs text-slate-500">
                      Chưa có lịch sử gợi ý AI cho yêu cầu này — danh sách là toàn bộ tham vấn viên.
                    </p>
                  ) : null}
                </div>
              )}

              <div className="mt-3 flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMode(null)
                    setReason('')
                    setSuggestedValue('')
                  }}
                  disabled={busy}
                >
                  Huỷ
                </Button>
                <Button
                  variant={mode === 'suggest' ? 'brand' : 'destructive'}
                  size="sm"
                  className="rounded-full"
                  onClick={() => handleReject(mode === 'suggest')}
                  disabled={busy}
                  data-testid="supervisor-review-submit"
                >
                  {busy ? 'Đang gửi…' : mode === 'suggest' ? 'Gửi đề xuất' : 'Từ chối yêu cầu'}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </EditorialRow>
  )
}

/* ──────────── Lịch sử gợi ý AI ──────────── */

/**
 * Lịch sử các lượt AI xếp hạng cho yêu cầu này.
 *
 * @param {{
 *   runs: Array<object>,
 *   counselorName: (id: string, snapshot?: object) => string,
 *   selectedCounselorId: string|null,
 * }} props
 */
function RecommendationHistory({ runs, counselorName, selectedCounselorId }) {
  if (runs.length === 0) {
    return (
      <EditorialCallout
        tone="amber"
        className="mt-4"
        label="Chưa có lịch sử gợi ý AI"
        message="Không có lượt gợi ý nào cho yêu cầu này. Bạn vẫn có thể đề xuất bác sĩ từ danh sách chung."
      />
    )
  }

  return (
    <section className="mt-4" aria-label="Lịch sử gợi ý AI">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <History className="h-4 w-4" aria-hidden="true" />
        Lịch sử gợi ý AI ({runs.length})
      </h3>
      <ol role="list" className="mt-2 space-y-3">
        {runs.map((run, runIndex) => {
          const runMeta = RUN_STATUS_META[run.status] ?? {
            label: run.status || 'Không rõ',
            variant: 'outline',
          }
          const recommendations = [...(run.choices ?? [])].sort(
            (a, b) => (a.rank ?? 0) - (b.rank ?? 0),
          )
          return (
            <li key={run.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold text-slate-800">
                  Lượt {runIndex === 0 ? 'mới nhất' : `#${runs.length - runIndex}`}
                </span>
                <Badge variant={runMeta.variant}>{runMeta.label}</Badge>
                <span className="text-xs text-slate-500">{formatDateTime(run.createdAt)}</span>
                {run.intakeVersionId ? (
                  <span className="truncate text-xs text-slate-400">
                    phiên bản đánh giá: {run.intakeVersionId}
                  </span>
                ) : null}
              </div>

              {recommendations.length === 0 ? (
                <p className="mt-2 text-[13px] text-slate-500">
                  Lượt này không có gợi ý nào được lưu.
                </p>
              ) : (
                <ol role="list" className="mt-3 space-y-2">
                  {recommendations.map((rec) => {
                    const selected = selectedCounselorId === rec.counselorId
                    return (
                      <li
                        key={`${run.id}-${rec.counselorId}`}
                        className={
                          selected
                            ? 'rounded-xl bg-brand-50 p-3 ring-1 ring-brand-200'
                            : 'rounded-xl bg-slate-900/[0.02] p-3'
                        }
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold tabular-nums text-slate-500">
                            #{rec.rank ?? '—'}
                          </span>
                          <span className="text-[14px] font-semibold text-slate-900">
                            {counselorName(rec.counselorId, rec.profileSnapshot)}
                          </span>
                          <Badge
                            variant={rec.eligibility?.current === true ? 'success' : 'outline'}
                          >
                            {rec.eligibility?.current === true
                              ? 'Đủ điều kiện'
                              : 'Chưa đủ điều kiện'}
                          </Badge>
                        </div>
                        {rec.explanation ? (
                          <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                            {rec.explanation}
                          </p>
                        ) : null}
                        {rec.eligibility?.current === false && rec.eligibility?.reason ? (
                          <p className="mt-1 text-[12.5px] leading-relaxed text-rose-700">
                            {rec.eligibility.reason}
                          </p>
                        ) : null}
                      </li>
                    )
                  })}
                </ol>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/**
 * Chuẩn hoá `intake.formulation` về object.
 *
 * ## Vì sao cần
 *
 * Cột `client_intakes.formulation` là `ntext` — server có thể trả về chuỗi
 * JSON thay vì object nếu route chỉ project thẳng cột mà không parse. Nếu FE
 * đưa thẳng chuỗi vào `FormulationDraft`, component sẽ rơi vào nhánh "AI chưa
 * tạo được bản nháp" — **không crash, không báo lỗi**, chỉ im lặng mất hồ sơ.
 * Đó là kiểu hỏng tệ nhất trên màn hình duyệt: supervisor tưởng ca không có
 * đánh giá.
 *
 * Vì vậy: chuỗi JSON hợp lệ → parse ra object; còn lại → `null` (hiện đúng
 * callout "chưa có bản nháp"), không ném lỗi.
 *
 * @param {unknown} raw
 * @returns {object|null}
 */
function normalizeFormulation(raw) {
  if (!raw) return null
  if (typeof raw === 'object') return raw
  if (typeof raw !== 'string') return null
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

/* ──────────── Hồ sơ đánh giá của 1 bệnh nhân ──────────── */

/**
 * Hồ sơ đánh giá cho supervisor.
 *
 * ## Vì sao có 2 tầng
 *
 * - **Tầng ngoài**: các trường của phiên bản intake đóng băng (nhóm tuổi, câu
 *   trả lời an toàn, thời điểm hoàn tất) + cờ khủng hoảng.
 * - **Tầng trong** (`FormulationDraft`): bản nháp 5P do AI sinh — 5 nhóm yếu
 *   tố, giả thuyết CBT, đánh giá rủi ro kèm lý do, thông tin còn thiếu.
 *   Tái dùng nguyên component của luồng client để hai nơi nói cùng một ngôn
 *   ngữ: đây là BẢN NHÁP, không phải chẩn đoán.
 *
 * @param {{intake: object}} props
 */
function IntakeDossier({ intake }) {
  const formulation = normalizeFormulation(intake.formulation)
  const crisis = hasCrisisFlag({ ...intake, formulation })

  return (
    <div className="mt-4 space-y-4">
      <div className="grid grid-cols-2 gap-4 rounded-2xl bg-slate-900/[0.03] p-4 sm:grid-cols-3">
        <div>
          <div className="text-xs font-semibold text-slate-500">Nhóm tuổi</div>
          <div className="mt-1 text-[15px] text-slate-800">{intake.ageGroup || '—'}</div>
        </div>
        <div>
          <div className="text-xs font-semibold text-slate-500">An toàn tức thì</div>
          <div className="mt-1 text-[15px] font-semibold text-slate-800">
            {SAFETY_LABELS[intake.safetyAnswer] ?? '—'}
          </div>
        </div>
        <div>
          <div className="text-xs font-semibold text-slate-500">Hoàn tất đánh giá</div>
          <div className="mt-1 text-[15px] text-slate-800">
            {intake.completedAt ? formatDateTime(intake.completedAt) : '—'}
          </div>
        </div>
      </div>

      {/* Cờ khủng hoảng — tính từ formulation 5P và câu trả lời an toàn */}
      {crisis ? (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="danger">Cờ khủng hoảng</Badge>
          {formulation?.riskAssessment?.immediateDanger ? (
            <Badge variant="danger">Nguy hiểm tức thì</Badge>
          ) : null}
          {formulation?.riskAssessment?.level === 'high' ? (
            <Badge variant="danger">Rủi ro cao</Badge>
          ) : null}
        </div>
      ) : null}

      {/* Bản nháp 5P — trọng tâm của màn hình duyệt */}
      {formulation ? (
        <section
          className="rounded-2xl border border-slate-200 bg-white p-5"
          aria-label="Bản nháp đánh giá 5P để giám sát viên rà soát"
        >
          {/*
            Khung của màn hình duyệt nói rõ AI đã viết gì và chuyên gia phải
            làm gì. `FormulationDraft` bên trong lo phần nội dung 5P — dùng
            chung nguyên component với luồng client để hai nơi hiển thị một
            hồ sơ giống nhau.
          */}
          <h3 className="text-lg font-semibold text-slate-900">
            Bản nháp AI để chuyên gia rà soát
          </h3>
          <p className="mt-1 text-[14px] leading-relaxed text-slate-600">
            AI tổng hợp từ câu chuyện của bệnh nhân. Đây là bản nháp tham khảo, không phải chẩn đoán
            — bạn cần đối chiếu lại trước khi quyết định duyệt.
          </p>
          <div className="mt-4">
            <FormulationDraft formulation={formulation} />
          </div>
        </section>
      ) : (
        <EditorialCallout
          tone="amber"
          message="Bệnh nhân chưa có bản nháp đánh giá 5P. Chưa đủ căn cứ lâm sàng để duyệt — hãy nhắc họ hoàn tất đánh giá."
        />
      )}
    </div>
  )
}
