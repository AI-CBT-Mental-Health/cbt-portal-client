/**
 * TherapistInboxPage — hộp thư yêu cầu kết nối của tham vấn viên.
 *
 * Phase 3 scope (xem ADR-001 §4.2):
 *  - Tab "Yêu cầu mới" (status=pending) — TVV xem và từ chối nếu không phù hợp.
 *  - Tab "Lịch sử" (accepted/declined/cancelled) — chỉ xem.
 *  - Decline modal bắt buộc nhập lý do (1-500 ký tự).
 *  - Phase 6 sẽ bổ sung filter theo ngày + bulk actions.
 *
 * Phase D: TVV KHÔNG tự accept nữa — việc gán bệnh nhân cho TVV là quyết
 * định chuyên môn của giám sát viên (`/supervisor/queue`). Trang này vì thế
 * không còn nút "Chấp nhận" và không còn modal accept (BE luôn trả 403).
 *
 * Nhân vật chính: yêu cầu đang chờ — ai gửi và họ nhắn gì. Mỗi hàng: avatar
 * + tên + trạng thái, lời nhắn trong bong bóng xám, nút "Từ chối" tinted đỏ.
 *
 * @file pages/TherapistInboxPage.jsx
 */

import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  ThumbsDown,
  User,
  X,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'

import {
  Alert,
  Button,
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialTabBar,
  Label,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Textarea,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { formatDateTime } from '@/core/format'
import {
  explainRespondError,
  useCounselorInbox,
  useDeclineConnectionRequest,
} from '@/features/connection-requests/data/useConnectionRequests'
import { getCurrentUser } from '@/stores/authStore'

const STATUS_META = {
  pending: { label: 'Đang chờ', tone: 'amber', Icon: Clock },
  accepted: { label: 'Đã chấp nhận', tone: 'emerald', Icon: CheckCircle2 },
  declined: { label: 'Đã từ chối', tone: 'rose', Icon: XCircle },
  cancelled: { label: 'Đã huỷ', tone: 'slate', Icon: X },
}

const TONE_TO_DOT = {
  amber: '#f59e0b',
  emerald: '#10b981',
  rose: '#ef4444',
  slate: '#64748b',
}

const TABS = [
  { id: 'pending', label: 'Yêu cầu mới' },
  { id: 'history', label: 'Lịch sử' },
]

export function TherapistInboxPage() {
  const [tab, setTab] = useState('pending')
  const [declineTarget, setDeclineTarget] = useState(null)

  const user = getCurrentUser()
  /**
   * Phase D — bác sĩ KHÔNG tự accept nữa.
   * Việc gán bệnh nhân cho bác sĩ là quyết định của giám sát viên (xem
   * `assertCounselorCannotSelfAccept` ở BE). Bác sĩ chỉ còn `decline` (từ
   * chối) để giám sát viên xem xét lại.
   *
   * Trang này chỉ dành cho TVV: supervisor không còn route `/supervisor/inbox`
   * (redirect sang `/supervisor/queue`). Trước đây supervisor vào đây ở chế độ
   * "chỉ đọc" — cùng dữ liệu, khác bộ nút, và phần lớn nút trả 403.
   */
  const canManage = user?.role === 'therapist'
  /**
   * 2 query riêng cho 2 tab.
   *
   * Lọc `pending` / `history` phải do BE làm (query param `status`) — nếu
   * lọc client-side trên dữ liệu đã phân trang thì 1 trang 50 yêu cầu có
   * thể không chứa request `pending` nào → tab "Yêu cầu mới" hiển thị rỗng
   * dù vẫn còn hàng chục yêu cầu đang chờ ở trang sau.
   */
  const pendingInbox = useCounselorInbox({ status: 'pending' })
  const historyInbox = useCounselorInbox({ status: 'history' })
  const { requests, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    pendingInbox

  /**
   * Số đếm theo tab — lấy từ độ dài list đã tải.
   *
   * Đây là số của các trang đã tải, không phải tổng thật (giống hạn chế đã
   * mô tả ở `useAlertStats`). Với hộp thư bác sĩ, 1 trang 50 là quá nhiều
   * để người dùng phải lật — nên con số này vẫn hữu ích.
   */
  const pendingCount = pendingInbox.requests.length
  const historyCount = historyInbox.requests.length
  const tabCounter = tab === 'pending' ? pendingCount : historyCount

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        className="max-w-none"
        eyebrow={pendingCount > 0 ? `${pendingCount} yêu cầu đang chờ` : undefined}
        title="Yêu cầu"
        em="kết nối"
        description="Giám sát viên duyệt trước khi bạn được gán khách hàng. Bạn có thể từ chối nếu không phù hợp."
      />

      <EditorialTabBar
        tabs={TABS.map((t) => ({
          id: t.id,
          label: `${t.label} (${t.id === 'pending' ? pendingCount : historyCount})`,
        }))}
        active={tab}
        onChange={setTab}
        counter={{ count: tabCounter, suffix: 'mục' }}
      />

      {isLoading ? (
        <EditorialEmpty eyebrow="Đang tải" message="Đang lấy hộp thư yêu cầu." />
      ) : isError ? (
        <EditorialCallout
          tone="rose"
          label="Lỗi tải dữ liệu"
          message="Không tải được hộp thư. Vui lòng thử lại."
        />
      ) : tab === 'pending' ? (
        <PendingSection
          requests={requests}
          canManage={canManage}
          onDecline={setDeclineTarget}
          onLoadMore={fetchNextPage}
          hasMore={hasNextPage}
          isLoadingMore={isFetchingNextPage}
        />
      ) : (
        <HistorySection
          requests={historyInbox.requests}
          onLoadMore={historyInbox.fetchNextPage}
          hasMore={historyInbox.hasNextPage}
          isLoadingMore={historyInbox.isFetchingNextPage}
        />
      )}

      {declineTarget && (
        <DeclineReasonModal request={declineTarget} onClose={() => setDeclineTarget(null)} />
      )}
    </div>
  )
}

/**
 * Tab "Yêu cầu mới" — danh sách pending; TVV chỉ từ chối được (accept do
 * giám sát viên duyệt).
 */
function PendingSection({ requests, canManage, onDecline, onLoadMore, hasMore, isLoadingMore }) {
  if (requests.length === 0) {
    return (
      <EditorialEmpty
        icon={CheckCircle2}
        eyebrow="Đã xử lý hết"
        message="Không còn yêu cầu nào đang chờ. Yêu cầu mới sẽ xuất hiện ở đây."
      />
    )
  }
  return (
    <EditorialSection title="Đang chờ" meta={`${requests.length} mục`} animationDelay={120}>
      {/* Khung cuộn cố định: chiều cao section không phình theo số yêu
          cầu — danh sách tự cuộn trong 1 khung (ListView). */}
      <EditorialRowList
        stagger={140}
        increment={50}
        scroll="Danh sách yêu cầu đang chờ"
        onLoadMore={onLoadMore}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
      >
        {requests.map((r) => (
          <RequestRow key={r.id} request={r} canManage={canManage} onDecline={onDecline} />
        ))}
      </EditorialRowList>
    </EditorialSection>
  )
}

/**
 * Tab "Lịch sử" — chỉ xem, không có action.
 */
function HistorySection({ requests, onLoadMore, hasMore, isLoadingMore }) {
  if (requests.length === 0) {
    return (
      <EditorialEmpty
        icon={Clock}
        eyebrow="Chưa có lịch sử"
        message="Yêu cầu đã xử lý sẽ xuất hiện ở đây."
      />
    )
  }
  return (
    <EditorialSection title="Lịch sử" meta={`${requests.length} mục`} animationDelay={120}>
      {/* Khung cuộn phân trang: chiều cao section không phình theo số yêu
          cầu — danh sách tự cuộn trong 1 khung (ScrollView). */}
      <EditorialRowList
        stagger={140}
        increment={50}
        scroll="Danh sách lịch sử yêu cầu"
        onLoadMore={onLoadMore}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
      >
        {requests.map((r) => (
          <RequestRow key={r.id} request={r} canManage={false} />
        ))}
      </EditorialRowList>
    </EditorialSection>
  )
}

/**
 * Row 1 yêu cầu — dùng chung cho pending + history.
 */
function RequestRow({ request, canManage, onDecline }) {
  const meta = STATUS_META[request?.status] || STATUS_META.pending
  const StatusIcon = meta.Icon
  const displayName = request?.clientName || `Bệnh nhân #${request.clientId}`
  const isPending = request?.status === 'pending'
  const dotColor = TONE_TO_DOT[meta.tone] || TONE_TO_DOT.slate

  return (
    <EditorialRow size="lg">
      <div className="flex flex-wrap items-start gap-4">
        <div className="relative h-10 w-10 shrink-0">
          <div className="flex h-full w-full items-center justify-center rounded-full bg-brand-100 text-[15px] font-semibold text-brand-700">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white"
            style={{ backgroundColor: dotColor }}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-[15px] font-semibold text-slate-900">{displayName}</span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <StatusIcon className="h-3 w-3" style={{ color: dotColor }} aria-hidden="true" />
              {meta.label}
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <User className="h-3 w-3" />
              {request.clientId}
            </span>
            {request.clientEmail && (
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3 w-3" />
                {request.clientEmail}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Gửi {formatDateTime(request.createdAt)}
            </span>
            {request.proposedAt && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Đề xuất: {formatDateTime(request.proposedAt)}
              </span>
            )}
            {request.respondedAt && <span>Cập nhật: {formatDateTime(request.respondedAt)}</span>}
          </div>

          {request.message && (
            <div className="mt-3 rounded-2xl bg-slate-900/[0.035] px-4 py-3 text-sm leading-relaxed text-slate-700">
              <div className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                <MessageSquare className="h-3 w-3" aria-hidden="true" />
                Lời nhắn
              </div>
              <p className="whitespace-pre-line">{request.message}</p>
            </div>
          )}

          {request.declineReason && (
            <div className="mt-3">
              <EditorialCallout tone="rose" label="Lý do từ chối" message={request.declineReason} />
            </div>
          )}
        </div>

        {/* Actions — TVV chỉ từ chối được; accept do giám sát viên duyệt */}
        {canManage && isPending && (
          <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-3">
            <span
              className="inline-flex items-center gap-1.5 text-xs text-slate-500"
              title="Yêu cầu phải được giám sát viên duyệt trước khi bạn được gán bệnh nhân"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Chờ giám sát duyệt
            </span>
            <Button variant="destructive-tinted" size="sm" onClick={() => onDecline?.(request)}>
              <ThumbsDown aria-hidden="true" />
              Từ chối
            </Button>
          </div>
        )}
      </div>
    </EditorialRow>
  )
}

/* ============================================================
 * Decline modal — lý do bắt buộc, client sẽ thấy.
 * ============================================================ */

function DeclineReasonModal({ request, onClose }) {
  const declineMutation = useDeclineConnectionRequest()
  // `reasonError` — lỗi kiểm tra ở client (rỗng / quá 500 ký tự) → bám cạnh
  // ô nhập để người dùng biết chỗ nào sai. Lỗi từ server đi qua toast.
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState(null)
  const displayName = request?.clientName || `Bệnh nhân #${request.clientId}`

  const handleDecline = async () => {
    const trimmed = reason.trim()
    if (trimmed.length < 1) {
      setReasonError('Vui lòng nhập lý do từ chối.')
      return
    }
    if (trimmed.length > 500) {
      setReasonError('Lý do không quá 500 ký tự.')
      return
    }
    setReasonError(null)
    try {
      await declineMutation.mutateAsync({ id: request.id, declineReason: trimmed })
      onClose()
    } catch (err) {
      notify.error(explainRespondError(err, 'decline'))
    }
  }

  return (
    <Sheet open onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b border-slate-900/[0.06] p-5">
          <SheetTitle className="text-lg font-semibold tracking-[-0.01em]">
            Từ chối yêu cầu kết nối
          </SheetTitle>
          <SheetDescription>
            Từ chối yêu cầu từ <strong className="text-slate-900">{displayName}</strong>. Khách hàng
            sẽ nhận thông báo kèm lý do bên dưới.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="space-y-2">
            <Label htmlFor="decline-reason" required>
              Lý do từ chối
            </Label>
            <Textarea
              id="decline-reason"
              rows={4}
              placeholder="Ví dụ: Lịch làm việc tuần này đã kín..."
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                if (reasonError) setReasonError(null)
              }}
              maxLength={500}
              required
              data-testid="decline-reason"
            />
            <div className="text-right text-[11px] text-slate-400 tabular-nums">
              {reason.length} / 500
            </div>
          </div>
          {reasonError && (
            <Alert variant="error" className="flex items-start gap-2 rounded-xl">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {reasonError}
            </Alert>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose} disabled={declineMutation.isPending}>
              Huỷ bỏ
            </Button>
            <Button
              variant="destructive"
              onClick={handleDecline}
              disabled={declineMutation.isPending}
              className="gap-1.5"
            >
              {declineMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Gửi từ chối
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
