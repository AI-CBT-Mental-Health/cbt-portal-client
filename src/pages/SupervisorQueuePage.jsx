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
 *    (PHQ-9 / GAD-7 / mục tiêu) để quyết định trên cơ sở lâm sàng.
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
 */
import { Check, MessageCircle, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Button,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
  EditorialTabBar,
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
import { useCounselors, useRankedCounselors } from '@/features/counselors/data/useCounselors'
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

const STATUS_META = {
  pending: { label: 'Chờ duyệt', tone: 'text-amber-700' },
  approved: { label: 'Đã duyệt', tone: 'text-emerald-700' },
  awaiting_client: { label: 'Chờ client xác nhận', tone: 'text-sky-700' },
  accepted: { label: 'Đã kết nối', tone: 'text-emerald-700' },
  declined: { label: 'Đã từ chối', tone: 'text-rose-700' },
  cancelled: { label: 'Đã huỷ', tone: 'text-slate-500' },
  terminated: { label: 'Đã ngắt', tone: 'text-slate-500' },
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
  const crisisCount = pendingQueue.requests.filter((r) => r.intake?.phq9Crisis).length

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Một."
        title="Hàng đợi"
        em="yêu cầu"
        description="Đọc hồ sơ đánh giá, trao đổi với bệnh nhân qua kênh giám sát, rồi quyết định bác sĩ nào phù hợp. Bệnh nhân chỉ được kết nối sau khi bạn duyệt."
      />

      {/* Stats */}
      <EditorialSection eyebrow="Hai." title="Tình hình" animationDelay={120}>
        <div className="grid gap-8 sm:grid-cols-2">
          <EditorialStat value={pendingCount} caption="Chờ duyệt" />
          <EditorialStat
            value={crisisCount}
            caption="Cờ khủng hoảng"
            severity={crisisCount > 0 ? 'severe' : null}
          />
        </div>
      </EditorialSection>

      {/* Tabs */}
      <EditorialSection eyebrow="Ba." title="Hàng đợi" animationDelay={220}>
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
            <EditorialEmpty eyebrow="Tải..." message="Đang lấy yêu cầu." />
          ) : isError ? (
            <div className="border-l-4 border-rose-500 bg-rose-50/70 px-5 py-4 text-[13px] text-rose-700">
              Không tải được danh sách yêu cầu.{' '}
              <button type="button" onClick={() => refetch()} className="font-semibold underline">
                Thử lại
              </button>
            </div>
          ) : requests.length === 0 ? (
            <EditorialEmpty
              eyebrow="Yên."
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
  const { data: rankedData } = useRankedCounselors(
    {
      phq9Score: request.intake?.phq9Score,
      crisis: request.intake?.phq9Crisis,
      intakeText: request.intake?.broadGoal,
      ageGroup: request.intake?.ageGroup,
      limit: 20,
      recommend: true,
    },
    { enabled: Boolean(request.intake) },
  )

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
    <EditorialRow className="block">
      {/* Header — người bệnh + bác sĩ được xin */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="text-[17px] font-medium text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {request.clientName || 'Bệnh nhân'}
            </span>
            <span
              className={cn('text-[11px] font-medium uppercase tracking-[0.14em]', statusMeta.tone)}
            >
              {statusMeta.label}
            </span>
            {request.origin === 'supervisor' && (
              <span className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
                · đề xuất của giám sát viên
              </span>
            )}
          </div>
          <p className="mt-1 text-[12px] text-slate-500">
            Xin kết nối với{' '}
            <span className="font-medium text-slate-700">
              {request.counselorName || 'Tham vấn viên'}
            </span>{' '}
            · {formatDateTime(request.createdAt)}
          </p>
        </div>

        <Link to="/supervisor/chat">
          <Button variant="ghost" size="sm">
            <MessageCircle className="h-3.5 w-3.5" />
            Trao đổi
          </Button>
        </Link>
      </div>

      {/* Hồ sơ đánh giá */}
      {request.intake ? (
        <div className="mt-4 grid gap-4 border-y border-slate-200 py-4 sm:grid-cols-4">
          <IntakeMetric
            label="PHQ-9"
            value={request.intake.phq9Score}
            max={27}
            severity={request.intake.phq9Severity}
          />
          <IntakeMetric label="GAD-7" value={request.intake.gad7Score} max={21} severity={null} />
          <div>
            <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
              Mức độ
            </div>
            <div
              className={cn(
                'mt-1 text-[15px] font-medium',
                SEVERITY_META[request.intake.phq9Severity]?.tone ?? 'text-slate-700',
              )}
            >
              {SEVERITY_META[request.intake.phq9Severity]?.label ?? '—'}
            </div>
            {request.intake.phq9Crisis && (
              <div className="mt-0.5 text-[11px] font-medium text-rose-700">Cờ khủng hoảng</div>
            )}
          </div>
          <div>
            <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
              Nhóm tuổi
            </div>
            <div className="mt-1 text-[15px] text-slate-800">{request.intake.ageGroup || '—'}</div>
          </div>
        </div>
      ) : (
        <div className="mt-4 border-l-2 border-amber-400/70 bg-amber-50/50 px-4 py-2.5 text-[12px] text-amber-800">
          Bệnh nhân chưa hoàn tất đánh giá ban đầu — hãy nhắc họ làm đánh giá trước khi duyệt.
        </div>
      )}

      {/* Mục tiêu */}
      {request.intake?.broadGoal && (
        <p className="mt-3 border-l-2 border-slate-200 pl-3 text-[13px] leading-relaxed text-slate-600">
          <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
            Mục tiêu
          </span>
          <br />
          {request.intake.broadGoal}
        </p>
      )}

      {/* Lời nhắn của client */}
      {request.message && (
        <p className="mt-3 border-l-2 border-slate-200 pl-3 text-[14px] leading-relaxed text-slate-700">
          &ldquo;{request.message}&rdquo;
        </p>
      )}

      {/* Ghi chú review đã có */}
      {request.reviewNote && !isActionable && (
        <p className="mt-3 text-[12px] text-slate-600">
          <strong>Ghi chú:</strong> {request.reviewNote}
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
                onClick={handleApprove}
                disabled={busy}
                data-testid="supervisor-review-approve"
              >
                <Check className="h-3.5 w-3.5" />
                Duyệt
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMode('suggest')}
                disabled={busy}
              >
                Đề xuất bác sĩ khác
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMode('reject')}
                disabled={busy}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <X className="h-3.5 w-3.5" />
                Từ chối
              </Button>
            </div>
          )}

          {mode !== null && (
            <div className="border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                {mode === 'suggest' ? 'Đề xuất bác sĩ khác' : 'Lý do từ chối'}
              </div>

              <Textarea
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
                  <div className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                    Bác sĩ đề xuất
                  </div>
                  <Select
                    value={suggestedCounselorId}
                    onValueChange={setSuggestedCounselorId}
                    disabled={busy}
                  >
                    <SelectTrigger data-testid="supervisor-review-suggest-select">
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

/* ──────────── 1 chỉ số intake ──────────── */
function IntakeMetric({ label, value, max, severity }) {
  const meta = severity ? SEVERITY_META[severity] : null
  return (
    <div>
      <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
        {label}
      </div>
      <div
        className={cn('mt-1 text-[15px] font-medium tabular-nums', meta?.tone ?? 'text-slate-800')}
      >
        {value == null ? '—' : value}
        {value != null && max != null && <span className="text-[12px] text-slate-400">/{max}</span>}
      </div>
      {value != null && max != null && (
        <div className="mt-1.5 h-1 w-full bg-slate-100">
          <div
            className={cn('h-full', meta?.bar ?? 'bg-slate-400')}
            style={{ width: `${Math.min(100, (value / max) * 100)}%` }}
          />
        </div>
      )}
    </div>
  )
}
