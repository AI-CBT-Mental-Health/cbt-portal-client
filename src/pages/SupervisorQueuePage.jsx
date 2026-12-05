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
 *    (bản nháp 5P + PHQ-9/GAD-7 nếu có) để quyết định trên cơ sở lâm sàng.
 * 2. **Tất cả** (`status='all'`) — tra cứu lịch sử, chỉ đọc (mọi trạng thái,
 *    kèm ghi chú duyệt / lý do từ chối).
 *
 * `/supervisor/review` và `/supervisor/inbox` redirect về đây để link cũ
 * không chết.
 *
 * ## Ba hành động (chỉ ở tab Chờ duyệt)
 *
 * 1. **Duyệt** (`POST /:id/supervisor-approve`) — gán bác sĩ ngay + mở chat.
 * 2. **Đề xuất bác sĩ khác** (`POST /:id/supervisor-reject` + `suggestedCounselorId`)
 *    — tạo yêu cầu mới `origin='supervisor'` cho client xác nhận.
 * 3. **Từ chối** (`POST /:id/supervisor-reject`) — không đề xuất ai.
 *
 * Mỗi yêu cầu chỉ duyệt một lần (server chặn qua `reviewed_at`) — nên nút
 * thao tác bị khoá sau khi xử lý.
 *
 * ## Rà soát 5P — nội dung cốt lõi của màn hình duyệt
 *
 * Luồng intake mới bỏ bảng hỏi PHQ-9: client kể câu chuyện, server gọi AI sinh
 * **bản nháp formulation 5P** rồi lưu. Supervisor duyệt dựa trên bản nháp đó.
 *
 * Ba điều tuyệt đối ở màn hình này:
 *
 * 1. **Bản nháp AI, không phải chẩn đoán.** UI luôn nói rõ điều đó — bản nháp
 *    cần chuyên gia có thẩm quyền xem lại trước khi dùng.
 * 2. **Thiếu dữ liệu ≠ bằng 0.** `phq9Score` / `phq9Severity` có thể `null`
 *    (client không làm bảng hỏi) → hiện dấu gạch dài, KHÔNG bịa điểm 0 hay
 *    nhãn "Nhẹ" tối thiểu.
 * 3. **Cờ khủng hoảng theo formulation.** Rủi ro `high` hoặc
 *    `immediateDanger` trong bản nháp 5P phải bật cờ, kể cả khi
 *    `phq9Crisis` cũ = false.
 *
 * Nhân vật chính: từng yêu cầu đang chờ — mỗi yêu cầu là một tile riêng với
 * hồ sơ 5P ở giữa, vì quyết định phải dựa trên bản nháp lâm sàng.
 */
import { AlertTriangle, Check, Inbox, MessageCircle, X } from 'lucide-react'
import { useId, useState } from 'react'
import { Link } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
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
import { formatDateTime } from '@/core/format'
import {
  explainReviewError,
  useSupervisorApprove,
  useSupervisorReject,
  useSupervisorReviewQueue,
} from '@/features/connection-requests/data/useConnectionRequests'
import { countCrisisFlags, hasCrisisFlag } from '@/features/connection-requests/domain/reviewRisk'
import { useCounselors, useRankedCounselors } from '@/features/counselors/data/useCounselors'
import { FormulationDraft } from '@/features/intake/ui/FormulationDraft'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'pending', label: 'Chờ duyệt' },
  { id: 'all', label: 'Tất cả' },
]

/** Mức độ PHQ-9 → nhãn + tone hiển thị. */
const SEVERITY_META = {
  minimal: { label: 'Nhẹ', tone: 'text-emerald-700', bar: 'bg-emerald-500' },
  mild: { label: 'Nhẹ vừa', tone: 'text-teal-700', bar: 'bg-teal-500' },
  moderate: { label: 'Trung bình', tone: 'text-amber-700', bar: 'bg-amber-500' },
  'moderately-severe': { label: 'Nặng vừa', tone: 'text-orange-700', bar: 'bg-orange-500' },
  severe: { label: 'Nặng', tone: 'text-rose-700', bar: 'bg-rose-600' },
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
  const push = useToastStore((s) => s.push)
  const approve = useSupervisorApprove()
  const reject = useSupervisorReject()
  const { data: counselorsData } = useCounselors()
  /**
   * Xếp hạng bác sĩ cho hồ sơ này.
   *
   * `clientId` là BẮT BUỘC: BE đọc `client_intakes` theo id này (role staff
   * không được mặc định lấy hồ sơ của chính mình). Còn `phq9Score` /
   * `gad7Score` thì KHÔNG gửi — luồng 5P chấm điểm theo formulation trong
   * DB, và điểm tự khai của client không phải căn cứ ghép bác sĩ.
   *
   * `intakeText` cũng KHÔNG gửi: BE đã tự đọc narrative thật của client trong
   * `client_intakes` khi param vắng. Gửi `broadGoal` (một dòng mục tiêu) sẽ
   * ghi đè narrative — server dùng narrative để suy ra chuyên môn, nên mục
   * tiêu ngắn làm mất gợi ý mà người bệnh thực sự cần.
   */
  const { data: rankedData } = useRankedCounselors(
    {
      clientId: request.clientId,
      ageGroup: request.intake?.ageGroup,
      limit: 20,
      recommend: true,
    },
    { enabled: Boolean(request.intake) },
  )

  const reasonId = useId()
  const selectId = useId()
  const [mode, setMode] = useState(null) // null | 'reject' | 'suggest'
  const [reason, setReason] = useState('')
  const [suggestedCounselorId, setSuggestedCounselorId] = useState('')

  const statusMeta = STATUS_META[request.status] ?? STATUS_META.pending
  const isActionable = request.status === 'pending'
  const busy = approve.isPending || reject.isPending

  const counselors = counselorsData?.counselors ?? []
  const rankedById = new Map((rankedData?.counselors ?? []).map((c) => [c.id, c]))

  const handleApprove = async () => {
    try {
      await approve.mutateAsync({
        id: request.id,
        ...(reason.trim() ? { note: reason.trim() } : {}),
      })
      push('success', 'Đã duyệt yêu cầu — bệnh nhân được kết nối')
    } catch (err) {
      push('error', explainReviewError(err, 'approve'))
    }
  }

  const handleReject = async (withSuggestion) => {
    if (!reason.trim()) {
      push('error', 'Vui lòng nhập lý do')
      return
    }
    if (withSuggestion && !suggestedCounselorId) {
      push('error', 'Vui lòng chọn bác sĩ đề xuất')
      return
    }
    try {
      const result = await reject.mutateAsync({
        id: request.id,
        reason: reason.trim(),
        suggestedCounselorId: withSuggestion ? suggestedCounselorId : null,
      })
      push(
        'success',
        result.suggestion
          ? 'Đã đề xuất bác sĩ khác — chờ bệnh nhân xác nhận'
          : 'Đã từ chối yêu cầu',
      )
      setMode(null)
      setReason('')
      setSuggestedCounselorId('')
    } catch (err) {
      push('error', explainReviewError(err, 'reject'))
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

      {/* Hồ sơ đánh giá — trọng tâm của quyết định */}
      {request.intake ? (
        <IntakeDossier intake={request.intake} />
      ) : (
        <EditorialCallout
          tone="amber"
          className="mt-4"
          message="Bệnh nhân chưa hoàn tất đánh giá ban đầu. Hãy nhắc họ làm đánh giá trước khi duyệt."
        />
      )}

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
                  <Select
                    value={suggestedCounselorId}
                    onValueChange={setSuggestedCounselorId}
                    disabled={busy}
                  >
                    <SelectTrigger id={selectId} data-testid="supervisor-review-suggest-select">
                      <SelectValue placeholder="Chọn bác sĩ phù hợp" />
                    </SelectTrigger>
                    <SelectContent>
                      {counselors
                        .filter((c) => c.id !== request.counselorId)
                        .map((c) => {
                          const ranked = rankedById.get(c.id)
                          const specialties = Array.isArray(c.specialty) ? c.specialty : []
                          const fit = ranked?.reasons ?? []
                          return (
                            <SelectItem key={c.id} value={c.id} className="py-2.5">
                              <span className="block font-medium">{c.fullName || c.id}</span>
                              <span className="block whitespace-normal text-xs text-slate-500">
                                {specialties.length
                                  ? specialties.join(', ')
                                  : 'Chưa cập nhật chuyên môn'}
                                {Number.isFinite(c.experience)
                                  ? ` · ${c.experience} năm kinh nghiệm`
                                  : ''}
                              </span>
                              <span className="block whitespace-normal text-xs text-slate-500">
                                {fit.length
                                  ? fit.join(' · ')
                                  : ranked
                                    ? `Điểm phù hợp ${ranked.matchScore}%`
                                    : c.bio || 'Chưa có dữ liệu phù hợp cụ thể'}
                                {c.certifications?.length
                                  ? ` · ${c.certifications.slice(0, 2).join(', ')}`
                                  : ''}
                              </span>
                            </SelectItem>
                          )
                        })}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="mt-3 flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMode(null)
                    setReason('')
                    setSuggestedCounselorId('')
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
 * - **Tầng ngoài** (`FormulationDraft`): bản nháp 5P do AI sinh — 5 nhóm yếu
 *   tố, giả thuyết CBT, đánh giá rủi ro kèm lý do, thông tin còn thiếu.
 *   Tái dùng nguyên component của luồng client (`@/features/intake/ui/
 *   FormulationDraft`) để hai nơi nói cùng một ngôn ngữ: đây là BẢN NHÁP,
 *   không phải chẩn đoán.
 * - **Tầng trong**: thang đo PHQ-9 / GAD-7 **nếu có**. Đây là dữ liệu bổ trợ
 *   cho ca cũ (bệnh nhân đã làm bảng hỏi). Nếu không có thì hiện dấu gạch dài
 *   — KHÔNG bịa điểm 0 và KHÔNG gắn nhãn "Nhẹ" tối thiểu.
 *
 * @param {{intake: object}} props
 */
function IntakeDossier({ intake }) {
  const formulation = normalizeFormulation(intake.formulation)
  const crisis = hasCrisisFlag({ ...intake, formulation })

  return (
    <div className="mt-4 space-y-4">
      {/*
        Thang đo PHQ-9 / GAD-7 là dữ liệu BỔ TRỢ.

        Một khối duy nhất cho mọi ca — kể cả ca không có điểm. Lý do: tách
        "có điểm" và "không có điểm" thành hai nhánh riêng dễ tạo ra chỗ lệch
        logic — nhánh này đọc `intake.phq9Score`, nhánh kia hardcode `null`, và
        một ca thiếu dữ liệu có thể rơi vào nhánh sai. Ở đây mọi giá trị đều
        đến từ `intake`; `IntakeMetric` tự hiện dấu gạch dài khi null — KHÔNG
        bao giờ bịa điểm 0 hay nhãn "Nhẹ" tối thiểu.
      */}
      <div
        className={cn(
          'grid grid-cols-2 gap-4 rounded-2xl p-4 sm:grid-cols-4',
          crisis ? 'bg-rose-50 ring-1 ring-rose-200' : 'bg-slate-900/[0.03]',
        )}
      >
        <IntakeMetric
          label="PHQ-9"
          value={intake.phq9Score}
          max={27}
          severity={intake.phq9Severity}
        />
        <IntakeMetric label="GAD-7" value={intake.gad7Score} max={21} severity={null} />
        <div>
          <div className="text-xs font-semibold text-slate-500">Mức độ</div>
          <div
            className={cn(
              'mt-1 text-[15px] font-semibold',
              SEVERITY_META[intake.phq9Severity]?.tone ?? 'text-slate-700',
            )}
          >
            {SEVERITY_META[intake.phq9Severity]?.label ?? '—'}
          </div>
        </div>
        <div>
          <div className="text-xs font-semibold text-slate-500">Nhóm tuổi</div>
          <div className="mt-1 text-[15px] text-slate-800">{intake.ageGroup || '—'}</div>
        </div>
      </div>

      {/* Cờ khủng hoảng — tính từ formulation 5P lẫn cờ PHQ-9 cũ */}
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
          <h3 className="text-lg font-semibold text-slate-900">Bản nháp AI để chuyên gia rà soát</h3>
          <p className="mt-1 text-[14px] leading-relaxed text-slate-600">
            AI tổng hợp từ câu chuyện của bệnh nhân. Đây là bản nháp tham khảo, không phải
            chẩn đoán — bạn cần đối chiếu lại trước khi quyết định duyệt.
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

/* ──────────── 1 chỉ số intake ──────────── */
function IntakeMetric({ label, value, max, severity }) {
  const meta = severity ? SEVERITY_META[severity] : null
  return (
    <div>
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div
        className={cn(
          'mt-1 text-2xl font-semibold leading-none tracking-[-0.02em] tabular-nums',
          meta?.tone ?? 'text-slate-900',
        )}
      >
        {value == null ? '—' : value}
        {value != null && max != null && (
          <span className="text-[13px] font-medium tracking-normal text-slate-400">/{max}</span>
        )}
      </div>
      {value != null && max != null && (
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-900/[0.06]">
          <div
            className={cn('h-full', meta?.bar ?? 'bg-slate-400')}
            style={{ width: `${Math.min(100, (value / max) * 100)}%` }}
          />
        </div>
      )}
    </div>
  )
}
