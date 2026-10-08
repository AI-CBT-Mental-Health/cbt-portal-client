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
  ThumbsDown,
  User,
  X,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  Badge,
  Button,
  Card,
  CardContent,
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
  pending: { label: 'Đang chờ', variant: 'warning', Icon: Clock },
  accepted: { label: 'Đã chấp nhận', variant: 'success', Icon: CheckCircle2 },
  declined: { label: 'Đã từ chối', variant: 'destructive', Icon: XCircle },
  cancelled: { label: 'Đã huỷ', variant: 'info', Icon: X },
}

const TABS = [
  { id: 'pending', label: 'Yêu cầu mới', Icon: Inbox },
  { id: 'history', label: 'Lịch sử', Icon: Clock },
]

export function TherapistInboxPage() {
  const [tab, setTab] = useState('pending')
  const [acceptTarget, setAcceptTarget] = useState(null)
  const [declineTarget, setDeclineTarget] = useState(null)

  const user = getCurrentUser()
  const canManage = ['therapist', 'supervisor', 'admin'].includes(user?.role)

  const { data, isLoading, isError, refetch } = useCounselorInbox()
  const requests = useMemo(() => data?.requests ?? [], [data])

  const { pendingCount, historyCount, pending, history } = useMemo(() => {
    const pending = requests
      .filter((r) => r?.status === 'pending')
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    const history = requests
      .filter((r) => r?.status !== 'pending')
      .sort(
        (a, b) =>
          new Date(b.respondedAt || b.createdAt || 0) -
          new Date(a.respondedAt || a.createdAt || 0),
      )
    return {
      pendingCount: pending.length,
      historyCount: history.length,
      pending,
      history,
    }
  }, [requests])

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Hộp thư</h6>
        <h4>Yêu cầu <em>kết nối</em></h4>
        <p>
          {user?.role === 'therapist'
            ? 'Các yêu cầu kết nối từ bệnh nhân. Chấp nhận yêu cầu sẽ tự động gán bạn là tham vấn viên chính và huỷ các yêu cầu pending khác của cùng bệnh nhân.'
            : 'Giám sát toàn bộ yêu cầu kết nối trong hệ thống.'}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)]">
        {TABS.map((t) => {
          const Icon = t.Icon
          const count = t.id === 'pending' ? pendingCount : historyCount
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={
                tab === t.id
                  ? 'flex items-center gap-2 border-b-2 border-brand-500 px-4 py-2 text-sm font-semibold text-brand-700'
                  : 'flex items-center gap-2 border-b-2 border-transparent px-4 py-2 text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-text)]'
              }
            >
              <Icon className="h-4 w-4" /> {t.label}
              {count > 0 && (
                <Badge variant={t.id === 'pending' ? 'warning' : 'info'} className="text-[10px]">
                  {count}
                </Badge>
              )}
            </button>
          )
        })}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--color-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
        </div>
      ) : isError ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-rose-600">
            Không tải được hộp thư.{' '}
            <button
              type="button"
              onClick={() => refetch()}
              className="font-semibold underline"
            >
              Thử lại
            </button>
          </CardContent>
        </Card>
      ) : tab === 'pending' ? (
        <PendingList
          requests={pending}
          canManage={canManage}
          onAccept={setAcceptTarget}
          onDecline={setDeclineTarget}
        />
      ) : (
        <HistoryList requests={history} />
      )}

      {/* Modals */}
      {acceptTarget && (
        <AcceptConfirmModal
          request={acceptTarget}
          onClose={() => setAcceptTarget(null)}
        />
      )}
      {declineTarget && (
        <DeclineReasonModal
          request={declineTarget}
          onClose={() => setDeclineTarget(null)}
        />
      )}
    </div>
  )
}

/**
 * Tab "Yêu cầu mới" — danh sách pending, có nút Accept/Decline.
 */
function PendingList({ requests, canManage, onAccept, onDecline }) {
  if (requests.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-bold">Không có yêu cầu mới</h3>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              Bạn đã xử lý hết các yêu cầu đang chờ. Hãy quay lại sau.
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }
  return (
    <ul className="space-y-3">
      {requests.map((r) => (
        <RequestCard
          key={r.id}
          request={r}
          canManage={canManage}
          onAccept={onAccept}
          onDecline={onDecline}
        />
      ))}
    </ul>
  )
}

/**
 * Tab "Lịch sử" — chỉ xem, không có action.
 */
function HistoryList({ requests }) {
  if (requests.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center text-sm text-[var(--color-muted)]">
          Chưa có lịch sử yêu cầu.
        </CardContent>
      </Card>
    )
  }
  return (
    <ul className="space-y-3">
      {requests.map((r) => (
        <RequestCard key={r.id} request={r} canManage={false} />
      ))}
    </ul>
  )
}

/**
 * Card 1 yêu cầu — dùng chung cho pending + history.
 */
function RequestCard({ request, canManage, onAccept, onDecline }) {
  const meta = STATUS_META[request?.status] || STATUS_META.pending
  const StatusIcon = meta.Icon
  const displayName = request?.clientName || `Bệnh nhân #${request.clientId}`
  const isPending = request?.status === 'pending'

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex flex-wrap items-start gap-4">
          {/* Avatar client */}
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-brand-700">
            <span className="text-sm font-semibold">
              {displayName.charAt(0).toUpperCase()}
            </span>
          </div>

          {/* Nội dung chính */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate font-semibold">{displayName}</span>
              <Badge variant={meta.variant}>
                <StatusIcon className="h-3 w-3" /> {meta.label}
              </Badge>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-muted)]">
              <span className="flex items-center gap-1">
                <User className="h-3 w-3" />
                {request.clientId}
              </span>
              {request.clientEmail && (
                <span className="flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  {request.clientEmail}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Gửi lúc {formatDateTime(request.createdAt)}
              </span>
              {request.proposedAt && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Đề xuất: {formatDateTime(request.proposedAt)}
                </span>
              )}
              {request.respondedAt && (
                <span>• Cập nhật: {formatDateTime(request.respondedAt)}</span>
              )}
            </div>

            {request.message && (
              <div className="mt-2 flex items-start gap-2 rounded-md bg-[var(--color-surface-2)] p-2.5 text-xs">
                <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-muted)]" />
                <p className="whitespace-pre-line text-[var(--color-text)]">
                  {request.message}
                </p>
              </div>
            )}

            {request.declineReason && (
              <div className="mt-2 rounded-md border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                <strong>Lý do từ chối:</strong> {request.declineReason}
              </div>
            )}
          </div>

          {/* Actions */}
          {isPending && canManage && (
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
              <Button
                variant="brand"
                size="sm"
                onClick={() => onAccept?.(request)}
              >
                <Check className="h-4 w-4" /> Chấp nhận
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onDecline?.(request)}
                className="text-rose-600 hover:bg-rose-50"
              >
                <ThumbsDown className="h-4 w-4" /> Từ chối
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * Modal xác nhận Accept — Phase 3 chỉ confirm + chấp nhận ngay.
 * Phase 4 sẽ thêm UI cho LLM-suggested slot (counselor có thể điều chỉnh
 * trước khi commit).
 */
function AcceptConfirmModal({ request, onClose }) {
  const acceptMutation = useAcceptConnectionRequest()
  const [errorMsg, setErrorMsg] = useState('')

  const displayName = request?.clientName || `Bệnh nhân #${request.clientId}`

  const handleAccept = async () => {
    setErrorMsg('')
    try {
      const result = await acceptMutation.mutateAsync({ id: request.id })
      const cancelled = result?.peerCancelled?.length ?? 0
      const cancelledNote =
        cancelled > 0
          ? ` (đã tự huỷ ${cancelled} yêu cầu khác của cùng bệnh nhân)`
          : ''
      window.alert(
        `Đã chấp nhận yêu cầu của ${displayName}${cancelledNote}. Bệnh nhân đã được thông báo.`,
      )
      onClose?.()
    } catch (err) {
      setErrorMsg(explainRespondError(err, 'accept'))
    }
  }

  return (
    <Drawer
      open
      onClose={acceptMutation.isPending ? undefined : onClose}
      title="Chấp nhận yêu cầu kết nối"
      description={`Xác nhận đồng ý làm tham vấn viên chính cho ${displayName}?`}
      width="max-w-md"
    >
      <div className="space-y-4">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Lưu ý:</p>
              <ul className="mt-1 list-inside list-disc space-y-0.5">
                <li>Bạn sẽ trở thành tham vấn viên chính của bệnh nhân này.</li>
                <li>
                  Tất cả yêu cầu pending khác của cùng bệnh nhân sẽ tự động bị
                  huỷ.
                </li>
                <li>
                  Bệnh nhân sẽ nhận được thông báo ngay. Bạn có thể liên hệ qua
                  mục Phiên hoặc Chat.
                </li>
              </ul>
            </div>
          </div>
        </div>

        {request.message && (
          <div>
            <Label className="text-xs">Lời nhắn từ bệnh nhân</Label>
            <div className="mt-1.5 rounded-md bg-[var(--color-surface-2)] p-2.5 text-xs text-[var(--color-text)]">
              {request.message}
            </div>
          </div>
        )}

        {request.proposedAt && (
          <div>
            <Label className="text-xs">Thời gian đề xuất</Label>
            <p className="mt-1.5 text-sm font-medium">
              {formatDateTime(request.proposedAt)}
            </p>
            <p className="mt-1 text-[11px] text-[var(--color-muted)]">
              Bạn có thể đề xuất lịch khác sau khi accept.
            </p>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={acceptMutation.isPending}
          >
            Huỷ bỏ
          </Button>
          <Button
            type="button"
            variant="brand"
            onClick={handleAccept}
            disabled={acceptMutation.isPending}
          >
            {acceptMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Đang xử lý...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" /> Xác nhận chấp nhận
              </>
            )}
          </Button>
        </div>
      </div>
    </Drawer>
  )
}

/**
 * Modal bắt buộc nhập lý do từ chối.
 */
function DeclineReasonModal({ request, onClose }) {
  const declineMutation = useDeclineConnectionRequest()
  const [reason, setReason] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const displayName = request?.clientName || `Bệnh nhân #${request.clientId}`

  const handleDecline = async () => {
    setErrorMsg('')
    const trimmed = reason.trim()
    if (trimmed.length < 1) {
      setErrorMsg('Vui lòng nhập lý do từ chối (tối thiểu 1 ký tự).')
      return
    }
    if (trimmed.length > 500) {
      setErrorMsg('Lý do từ chối tối đa 500 ký tự.')
      return
    }
    try {
      await declineMutation.mutateAsync({ id: request.id, declineReason: trimmed })
      window.alert(`Đã từ chối yêu cầu của ${displayName}. Bệnh nhân sẽ nhận được thông báo.`)
      onClose?.()
    } catch (err) {
      setErrorMsg(explainRespondError(err, 'decline'))
    }
  }

  return (
    <Drawer
      open
      onClose={declineMutation.isPending ? undefined : onClose}
      title="Từ chối yêu cầu kết nối"
      description={`Lý do sẽ được gửi cho ${displayName}.`}
      width="max-w-md"
    >
      <div className="space-y-4">
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Lưu ý:</p>
              <p className="mt-1">
                Sau khi từ chối, bệnh nhân sẽ không thể gửi lại yêu cầu cho bạn
                trong tương lai. Hãy chọn lý do lịch sự để bệnh nhân hiểu và tìm
                được tham vấn viên phù hợp khác.
              </p>
            </div>
          </div>
        </div>

        {request.message && (
          <div>
            <Label className="text-xs">Lời nhắn từ bệnh nhân</Label>
            <div className="mt-1.5 rounded-md bg-[var(--color-surface-2)] p-2.5 text-xs text-[var(--color-text)]">
              {request.message}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="decline-reason" className="flex items-center gap-1.5">
            <ThumbsDown className="h-3.5 w-3.5" /> Lý do từ chối
            <span className="text-rose-500">*</span>
          </Label>
          <Textarea
            id="decline-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            maxLength={500}
            placeholder="Ví dụ: Hiện tại tôi không nhận thêm bệnh nhân mới. Bạn có thể tìm tham vấn viên khác phù hợp..."
          />
          <p className="text-[11px] text-[var(--color-muted)]">
            {reason.length}/500 ký tự
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={declineMutation.isPending}
          >
            Huỷ bỏ
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDecline}
            disabled={declineMutation.isPending || !reason.trim()}
          >
            {declineMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Đang gửi...
              </>
            ) : (
              <>
                <ThumbsDown className="h-4 w-4" /> Xác nhận từ chối
              </>
            )}
          </Button>
        </div>
      </div>
    </Drawer>
  )
}
