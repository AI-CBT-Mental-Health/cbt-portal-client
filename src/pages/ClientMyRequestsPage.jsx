/**
 * ClientMyRequestsPage — bệnh nhân quản lý các yêu cầu kết nối đã gửi.
 *
 * Mục đích (xem ADR-001 §4.2):
 *  - Hiển thị tất cả request của client (mọi status).
 *  - Cho phép huỷ các request đang pending.
 *  - Là đích đến của banner dashboard khi client đạt cap 3 pending.
 *
 * Phase 2 scope: chỉ pending + accepted/declined/cancelled đơn giản. Phase 3
 * sẽ bổ sung nút "Xem buổi hẹn" cho accepted (khi LLM đã tạo session).
 *
 * @file pages/ClientMyRequestsPage.jsx
 */

import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  MessageSquare,
  Send,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import {
  Badge,
  Button,
  Card,
  CardContent,
  SectionHeading,
} from '@/components/ui'
import { formatDateTime } from '@/core/format'
import {
  filterPending,
  useCancelConnectionRequest,
  useMyConnectionRequests,
  useTerminateConnectionRequest,
} from '@/features/connection-requests/data/useConnectionRequests'

/** Mapping trạng thái → màu badge + icon + label. */
const STATUS_META = {
  pending: {
    label: 'Đang chờ',
    variant: 'warning',
    Icon: Clock,
  },
  accepted: {
    label: 'Đã chấp nhận',
    variant: 'success',
    Icon: CheckCircle2,
  },
  declined: {
    label: 'Bị từ chối',
    variant: 'destructive',
    Icon: XCircle,
  },
  cancelled: {
    label: 'Đã huỷ',
    variant: 'info',
    Icon: X,
  },
  terminated: {
    label: 'Đã ngắt kết nối',
    variant: 'muted',
    Icon: X,
  },
}

const PENDING_LIMIT = 3

export function ClientMyRequestsPage() {
  const { data, isLoading, isError, refetch } = useMyConnectionRequests()
  const cancelMutation = useCancelConnectionRequest()
  const terminateMutation = useTerminateConnectionRequest()

  const requests = useMemo(() => data?.requests ?? [], [data])

  // Sắp xếp: pending trước (mới nhất trước), rồi accepted, rồi declined/
  // cancelled/terminated.
  const sorted = useMemo(() => {
    const order = { pending: 0, accepted: 1, declined: 2, cancelled: 3, terminated: 4 }
    return [...requests].sort((a, b) => {
      const oa = order[a?.status] ?? 99
      const ob = order[b?.status] ?? 99
      if (oa !== ob) return oa - ob
      return new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0)
    })
  }, [requests])

  const pendingCount = filterPending(requests).length

  const handleCancel = async (id) => {
    if (!window.confirm('Bạn có chắc muốn huỷ yêu cầu kết nối này?')) return
    try {
      await cancelMutation.mutateAsync({ id })
    } catch (err) {
      // Modal/toast sẽ hiển thị message; không cần làm gì thêm ở đây.

      window.alert(err?.message || 'Không thể huỷ yêu cầu, vui lòng thử lại.')
    }
  }

  const handleTerminate = async (id, displayName) => {
    const reason = window.prompt(
      `Bạn đang ngắt kết nối với ${displayName}.\n` +
        'Bạn có thể chia sẻ lý do (không bắt buộc) — giúp hệ thống hỗ trợ tốt hơn:',
    )
    // window.prompt tra ve null neu user bam Cancel -> khong terminate.
    if (reason === null) return
    const ok = window.confirm(
      'Sau khi ngắt kết nối, bạn có thể gửi yêu cầu mới tới tham vấn viên khác. Tiếp tục?',
    )
    if (!ok) return
    try {
      await terminateMutation.mutateAsync({ id, reason: reason || null })
    } catch (err) {
      window.alert(err?.message || 'Không thể ngắt kết nối, vui lòng thử lại.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Yêu cầu kết nối</h6>
        <h4>Yêu cầu của <em>tôi</em></h4>
        <p>
          Theo dõi trạng thái các yêu cầu kết nối tới tham vấn viên. Bạn có
          thể gửi tối đa {PENDING_LIMIT} yêu cầu đang chờ cùng lúc.
        </p>
      </div>

      {/* Tổng quan */}
      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Đang chờ"
          value={pendingCount}
          hint={`/ ${PENDING_LIMIT}`}
          icon={Clock}
          tone={pendingCount >= PENDING_LIMIT ? 'danger' : 'warning'}
        />
        <SummaryCard
          label="Đã chấp nhận"
          value={sorted.filter((r) => r?.status === 'accepted').length}
          icon={CheckCircle2}
          tone="success"
        />
        <SummaryCard
          label="Bị từ chối / Đã huỷ"
          value={sorted.filter((r) => ['declined', 'cancelled', 'terminated'].includes(r?.status)).length}
          icon={XCircle}
          tone="muted"
        />
      </div>

      {/* Banner cảnh báo khi đạt cap */}
      {pendingCount >= PENDING_LIMIT && (
        <Card>
          <CardContent className="flex items-start gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="flex-1 text-sm">
              <p className="font-semibold text-rose-700">
                Bạn đã đạt giới hạn {PENDING_LIMIT} yêu cầu đang chờ
              </p>
              <p className="mt-0.5 text-rose-600/80">
                Vui lòng huỷ bớt một yêu cầu bên dưới trước khi gửi yêu cầu
                mới, hoặc chờ tham vấn viên phản hồi.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* CTA gửi thêm */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold">Tìm thêm tham vấn viên?</div>
              <p className="text-xs text-[var(--color-muted)]">
                Khám phá hồ sơ các tham vấn viên khác trong hệ thống.
              </p>
            </div>
          </div>
          <Link to="/client/counselors">
            <Button variant="brand">
              <Send className="h-4 w-4" /> Xem danh sách
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* Danh sách */}
      <Card variant="gradient-border">
        <div className="h-1.5 rounded-t-[var(--radius-card)] bg-eduwell" />
        <CardContent className="p-6">
          <SectionHeading
            eyebrow="Danh sách"
            title="Tất cả yêu cầu"
            icon={Inbox}
          />

          {isLoading ? (
            <div className="mt-6 flex items-center justify-center gap-2 text-sm text-[var(--color-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
            </div>
          ) : isError ? (
            <div className="mt-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              Không tải được danh sách yêu cầu.{' '}
              <button
                type="button"
                onClick={() => refetch()}
                className="font-semibold underline"
              >
                Thử lại
              </button>
            </div>
          ) : sorted.length === 0 ? (
            <EmptyState />
          ) : (
            <ul className="mt-4 space-y-3">
              {sorted.map((r) => (
                <RequestRow
                  key={r.id}
                  request={r}
                  onCancel={handleCancel}
                  onTerminate={handleTerminate}
                  isCancelling={
                    cancelMutation.isPending &&
                    cancelMutation.variables?.id === r.id
                  }
                  isTerminating={
                    terminateMutation.isPending &&
                    terminateMutation.variables?.id === r.id
                  }
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

/**
 * Card tổng quan số lượng.
 */
function SummaryCard({ label, value, hint, icon: Icon, tone = 'muted' }) {
  const toneClass = {
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-rose-100 text-rose-700',
    muted: 'bg-[var(--color-surface-2)] text-[var(--color-muted)]',
  }[tone]
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${toneClass}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
            {label}
          </div>
          <div className="text-xl font-bold">
            {value}
            {hint && (
              <span className="ml-1 text-sm font-normal text-[var(--color-muted)]">
                {hint}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * 1 dòng trong danh sách yêu cầu.
 */
function RequestRow({ request, onCancel, onTerminate, isCancelling, isTerminating }) {
  const meta = STATUS_META[request?.status] || STATUS_META.pending
  const StatusIcon = meta.Icon
  // BE populate `counselorName` (string) — không trả object counselor.
  const displayName = request?.counselorName || `Tham vấn viên #${request.counselorId}`
  const canCancel = request?.status === 'pending'
  const canTerminate = request?.status === 'accepted'

  return (
    <li className="rounded-lg border border-[var(--color-border)] bg-white p-4 transition-shadow hover:shadow-sm">
      <div className="flex flex-wrap items-start gap-4">
        {/* Avatar counselor (initials, BE chưa trả avatar URL) */}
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
              <span>
                • Cập nhật: {formatDateTime(request.respondedAt)}
              </span>
            )}
          </div>

          {request.message && (
            <div className="mt-2 flex items-start gap-2 rounded-md bg-[var(--color-surface-2)] p-2 text-xs">
              <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-muted)]" />
              <p className="line-clamp-2 text-[var(--color-text)]">
                {request.message}
              </p>
            </div>
          )}

          {request.declineReason && (
            <div className="mt-2 rounded-md border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">
              <strong>Lý do từ chối:</strong> {request.declineReason}
            </div>
          )}

          {request.terminateReason && request.status === 'terminated' && (
            <div className="mt-2 rounded-md border border-slate-200 bg-slate-50 p-2 text-xs text-slate-700">
              <strong>Lý do ngắt kết nối:</strong> {request.terminateReason}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex shrink-0 flex-col items-end gap-2">
          {request.counselorId && (
            <Link to={`/counselors/${request.counselorId}`}>
              <Button variant="outline" size="sm">
                Xem hồ sơ
              </Button>
            </Link>
          )}
          {canCancel && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onCancel(request.id)}
              disabled={isCancelling}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              {isCancelling ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" /> Đang huỷ...
                </>
              ) : (
                <>
                  <X className="h-3 w-3" /> Huỷ yêu cầu
                </>
              )}
            </Button>
          )}
          {canTerminate && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onTerminate(request.id, displayName)}
              disabled={isTerminating}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              {isTerminating ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" /> Đang ngắt...
                </>
              ) : (
                <>
                  <X className="h-3 w-3" /> Huỷ kết nối
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </li>
  )
}

function EmptyState() {
  return (
    <div className="mt-6 rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-surface-2)] p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
        <UserPlus className="h-6 w-6" />
      </div>
      <h3 className="mt-3 font-semibold">Chưa có yêu cầu nào</h3>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        Khám phá hồ sơ tham vấn viên và gửi yêu cầu kết nối đầu tiên của bạn.
      </p>
      <Link to="/client/counselors" className="mt-4 inline-block">
        <Button variant="brand">
          <Send className="h-4 w-4" /> Tìm tham vấn viên
        </Button>
      </Link>
    </div>
  )
}
