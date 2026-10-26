/**
 * TherapistInboxPage — hộp thư yêu cầu kết nối cho tham vấn viên (và
 * supervisor/admin cũng có thể truy cập để giám sát).
 *
 * Phase 3 scope (xem ADR-001 §4.2):
 *  - Tab "Yêu cầu mới" (status=pending) — nơi TVV accept/decline.
 *  - Tab "Lịch sử" (accepted/declined/cancelled) — chỉ xem.
 *  - Accept modal xác nhận + (Phase 4 sẽ cho LLM suggest slot ở đây).
 *  - Decline modal bắt buộc nhập lý do (1-500 ký tự).
 *  - Phase 6 sẽ bổ sung filter theo ngày + bulk actions.
 *
 * EDITORIAL REDESIGN (Phase 2c):
 *  - Hero bg-eduwell → EditorialHero serif 44px.
 *  - Tab "rounded border-b-2 px-4 py-2" → EditorialTabBar underline.
 *  - <Card> cho mỗi request → EditorialRowList divide-y + EditorialRow.
 *  - <Button variant="brand"> Accept/Decline → inline-link underline.
 *  - Decline reason → EditorialCallout tone="rose".
 *  - Modals (Accept/Decline) GIỮ NGUYÊN (out of editorial scope).
 *
 * @file pages/TherapistInboxPage.jsx
 */

import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Inbox,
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
  Badge,
  Button,
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialTabBar,
  Label,
  Textarea,
  Drawer,
} from '@/components/ui'
import { formatDateTime } from '@/core/format'
import {
  explainRespondError,
  useAcceptConnectionRequest,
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
  const [acceptTarget, setAcceptTarget] = useState(null)
  const [declineTarget, setDeclineTarget] = useState(null)

  const user = getCurrentUser()
  /**
   * Phase D — bác sĩ KHÔNG tự accept nữa.
   *
   * Việc gán bệnh nhân cho bác sĩ là quyết định của giám sát viên (xem
   * `assertCounselorCannotSelfAccept` ở BE). Bác sĩ chỉ còn được phép
   * `decline` (từ chối) để giám sát viên xem xét lại.
   *
   * Supervisor/admin vào trang này chỉ để GIÁM SÁT: `assertCanRespond` đòi
   * `request.counselorId === actorId` nên mọi lời gọi accept/decline từ
   * supervisor đều trả 403 — hiện nút chỉ mời người dùng bấm vào hành động
   * chắc chắn thất bại. Họ quyết định ở `/supervisor/review`.
   */
  const isReadOnlyViewer = user?.role === 'supervisor' || user?.role === 'admin'
  const canAccept = !isReadOnlyViewer && user?.role !== 'therapist'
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
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Hộp thư."
        title="Yêu cầu"
        em="kết nối"
        description={
          user?.role === 'therapist'
            ? 'Các yêu cầu kết nối từ bệnh nhân. Yêu cầu sẽ được giám sát viên duyệt trước khi bạn được gán bệnh nhân — bạn có thể từ chối nếu không phù hợp.'
            : isReadOnlyViewer
              ? 'Chế độ giám sát — chỉ đọc. Việc duyệt và gán tham vấn viên nằm ở trang Duyệt yêu cầu.'
              : 'Giám sát toàn bộ yêu cầu kết nối trong hệ thống.'
        }
        cta={
          isReadOnlyViewer
            ? { label: 'Sang trang duyệt', href: '/supervisor/review' }
            : pendingCount > 0
              ? { label: `${pendingCount} đang chờ`, href: '/therapist/inbox' }
              : undefined
        }
      />

      {isReadOnlyViewer && (
        <EditorialCallout
          tone="slate"
          label="Chỉ đọc"
          message="Bạn chỉ xem được danh sách ở đây. Để duyệt, đề xuất bác sĩ khác hoặc từ chối, dùng trang Duyệt yêu cầu — nơi có kèm hồ sơ đánh giá ban đầu."
        />
      )}

      <EditorialTabBar
        tabs={TABS.map((t) => ({
          id: t.id,
          label: t.label,
        }))}
        active={tab}
        onChange={setTab}
        counter={{ count: tabCounter, suffix: 'mục' }}
      />

      {isLoading ? (
        <EditorialEmpty eyebrow="Tải..." message="Đang lấy hộp thư yêu cầu." />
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
          canAccept={canAccept}
          onAccept={setAcceptTarget}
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

      {/* Modals — giữ nguyên theo risk flag (out of editorial scope) */}
      {acceptTarget && (
        <AcceptConfirmModal request={acceptTarget} onClose={() => setAcceptTarget(null)} />
      )}
      {declineTarget && (
        <DeclineReasonModal request={declineTarget} onClose={() => setDeclineTarget(null)} />
      )}
    </div>
  )
}

/**
 * Tab "Yêu cầu mới" — danh sách pending, có nút Accept/Decline.
 */
function PendingSection({
  requests,
  canManage,
  canAccept,
  onAccept,
  onDecline,
  onLoadMore,
  hasMore,
  isLoadingMore,
}) {
  if (requests.length === 0) {
    return (
      <EditorialEmpty
        eyebrow="Yên."
        message="Bạn đã xử lý hết các yêu cầu đang chờ. Hãy quay lại sau."
      />
    )
  }
  return (
    <EditorialSection
      eyebrow="Mới."
      title="Yêu cầu đang chờ"
      meta={`${requests.length} mục`}
      animationDelay={120}
      className="border-b-0"
    >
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
          <RequestRow
            key={r.id}
            request={r}
            canManage={canManage}
            canAccept={canAccept}
            onAccept={onAccept}
            onDecline={onDecline}
          />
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
    return <EditorialEmpty eyebrow="Trống." message="Chưa có lịch sử yêu cầu." />
  }
  return (
    <EditorialSection
      eyebrow="Trước."
      title="Lịch sử yêu cầu"
      meta={`${requests.length} mục`}
      animationDelay={120}
      className="border-b-0"
    >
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
          <RequestRow key={r.id} request={r} canManage={false} canAccept={false} />
        ))}
      </EditorialRowList>
    </EditorialSection>
  )
}

/**
 * Row 1 yêu cầu — dùng chung cho pending + history.
 */
function RequestRow({ request, canManage, canAccept, onAccept, onDecline }) {
  const meta = STATUS_META[request?.status] || STATUS_META.pending
  const StatusIcon = meta.Icon
  const displayName = request?.clientName || `Bệnh nhân #${request.clientId}`
  const isPending = request?.status === 'pending'
  const dotColor = TONE_TO_DOT[meta.tone] || TONE_TO_DOT.slate

  return (
    <EditorialRow size="lg" interactive={isPending}>
      <div className="flex flex-wrap items-start gap-4">
        {/* Avatar client */}
        <div className="relative h-10 w-10 shrink-0">
          <div className="flex h-full w-full items-center justify-center rounded-full bg-slate-100 text-[15px] font-medium text-slate-700">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white"
            style={{ backgroundColor: dotColor }}
          />
        </div>

        {/* Nội dung chính */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span
              className="truncate text-[16px] font-medium text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {displayName}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-slate-500">
              <StatusIcon className="h-3 w-3" style={{ color: dotColor }} />
              {meta.label}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-500">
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
            <div className="mt-3 border-l border-slate-200 pl-3 text-[13px] leading-relaxed text-slate-700">
              <div className="mb-1 inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
                <MessageSquare className="h-3 w-3" />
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

        {/* Actions */}
        {canManage && isPending && (
          <div className="flex shrink-0 flex-col items-end gap-1.5 text-[13px] sm:flex-row sm:items-center sm:gap-4">
            {canAccept ? (
              <button
                type="button"
                onClick={() => onAccept?.(request)}
                className="group inline-flex items-center gap-1.5 border-b border-emerald-600 pb-0.5 font-medium text-emerald-700 transition hover:border-emerald-700"
              >
                <Check className="h-3.5 w-3.5" />
                Chấp nhận
              </button>
            ) : (
              // Phase D: bác sĩ không tự accept — giám sát viên duyệt.
              <span
                className="inline-flex items-center gap-1.5 text-[12px] text-slate-500"
                title="Yêu cầu phải được giám sát viên duyệt trước khi bạn được gán bệnh nhân"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Chờ giám sát duyệt
              </span>
            )}
            <button
              type="button"
              onClick={() => onDecline?.(request)}
              className="group inline-flex items-center gap-1.5 border-b border-rose-600 pb-0.5 font-medium text-rose-700 transition hover:border-rose-700"
            >
              <ThumbsDown className="h-3.5 w-3.5" />
              Từ chối
            </button>
          </div>
        )}
      </div>
    </EditorialRow>
  )
}

/* ============================================================
 * Modals (giữ nguyên theo risk flag — out of editorial scope)
 * ============================================================ */

function AcceptConfirmModal({ request, onClose }) {
  const acceptMutation = useAcceptConnectionRequest()
  const [error, setError] = useState(null)
  const displayName = request?.clientName || `Bệnh nhân #${request.clientId}`

  const handleAccept = async () => {
    try {
      await acceptMutation.mutateAsync(request.id)
      onClose()
    } catch (err) {
      setError(explainRespondError(err))
    }
  }

  return (
    <Drawer open onClose={onClose} title="Chấp nhận yêu cầu kết nối" side="right" width="md">
      <div className="space-y-4">
        <p className="text-sm text-slate-700">
          Bạn sắp chấp nhận yêu cầu từ <strong>{displayName}</strong>. Bạn sẽ trở thành tham vấn
          viên chính và các yêu cầu pending khác của bệnh nhân này sẽ bị huỷ.
        </p>
        {request?.proposedAt && (
          <div className="rounded-md bg-slate-50 p-3 text-sm">
            <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
              Đề xuất
            </div>
            <div className="mt-1 font-medium">{formatDateTime(request.proposedAt)}</div>
          </div>
        )}
        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="mr-1 inline h-4 w-4" />
            {error}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={acceptMutation.isPending}>
            Huỷ bỏ
          </Button>
          <Button
            variant="brand"
            onClick={handleAccept}
            disabled={acceptMutation.isPending}
            className="gap-1.5"
          >
            {acceptMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Xác nhận chấp nhận
          </Button>
        </div>
      </div>
    </Drawer>
  )
}

function DeclineReasonModal({ request, onClose }) {
  const declineMutation = useDeclineConnectionRequest()
  const [reason, setReason] = useState('')
  const [error, setError] = useState(null)
  const displayName = request?.clientName || `Bệnh nhân #${request.clientId}`

  const handleDecline = async () => {
    const trimmed = reason.trim()
    if (trimmed.length < 1) {
      setError('Vui lòng nhập lý do từ chối.')
      return
    }
    if (trimmed.length > 500) {
      setError('Lý do không quá 500 ký tự.')
      return
    }
    try {
      await declineMutation.mutateAsync({ id: request.id, reason: trimmed })
      onClose()
    } catch (err) {
      setError(explainRespondError(err))
    }
  }

  return (
    <Drawer open onClose={onClose} title="Từ chối yêu cầu kết nối" side="right" width="md">
      <div className="space-y-4">
        <p className="text-sm text-slate-700">
          Bạn sắp từ chối yêu cầu từ <strong>{displayName}</strong>. Bệnh nhân sẽ nhận được thông
          báo kèm lý do bên dưới.
        </p>
        <div className="space-y-2">
          <Label htmlFor="decline-reason">Lý do từ chối</Label>
          <Textarea
            id="decline-reason"
            rows={4}
            placeholder="Ví dụ: Lịch làm việc tuần này đã kín..."
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              if (error) setError(null)
            }}
            maxLength={500}
            data-testid="decline-reason"
          />
          <div className="text-right text-[11px] text-slate-400 tabular-nums">
            {reason.length} / 500
          </div>
        </div>
        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="mr-1 inline h-4 w-4" />
            {error}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={declineMutation.isPending}>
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
    </Drawer>
  )
}
