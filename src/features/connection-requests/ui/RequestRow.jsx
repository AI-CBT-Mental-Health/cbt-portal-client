import { Link } from 'react-router-dom'

import { STATUS_META } from '../domain/requestStatus'

import { Badge, Button } from '@/components/ui'
import { formatDateTime } from '@/core/format'
import { initials } from '@/core/format/initials'

function Note({ tone = 'slate', children }) {
  const palette = {
    slate: 'bg-slate-50 text-slate-700',
    sky: 'bg-sky-50 text-sky-900',
    emerald: 'bg-emerald-50 text-emerald-900',
    amber: 'bg-amber-50 text-amber-900',
    rose: 'bg-rose-50 text-rose-800',
  }[tone]
  return (
    <div className={`mt-3 rounded-2xl px-4 py-3 text-sm leading-relaxed ${palette}`}>
      {children}
    </div>
  )
}

/** One request in the inset grouped list; actions depend on status. */
export function RequestRow({
  request,
  onOpenChat,
  isOpeningChat,
  onCancel,
  onTerminate,
  onAcceptSuggestion,
  onRejectSuggestion,
  onOpenSupervision,
  isCancelling,
  isTerminating,
  isAcceptingSuggestion,
  isRejectingSuggestion,
}) {
  const meta = STATUS_META[request?.status] || STATUS_META.pending
  const displayName = request?.counselorName || `Tham vấn viên #${request.counselorId}`
  const canCancel = request?.status === 'pending'
  const canTerminate = request?.status === 'accepted'
  const isSuggestion = request?.status === 'awaiting_client'
  const isApproved = request?.status === 'approved' || request?.status === 'accepted'
  const fromSupervisor = request?.origin === 'supervisor'
  const suggestionBusy = isAcceptingSuggestion || isRejectingSuggestion

  return (
    <li role="listitem" className="px-5 py-5 sm:px-6">
      <div className="flex items-start gap-4">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600"
          aria-hidden="true"
        >
          {initials(displayName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="text-[17px] font-semibold text-slate-900">{displayName}</h3>
            <Badge variant={meta.variant}>{meta.label}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            {formatDateTime(request.createdAt)}
            {fromSupervisor ? ' · Giám sát viên đề xuất' : ''}
            {request.proposedAt ? ` · Đề xuất: ${formatDateTime(request.proposedAt)}` : ''}
          </p>

          {request.message ? (
            <p className="mt-3 text-[15px] leading-relaxed text-slate-700">“{request.message}”</p>
          ) : null}

          {request.reviewNote ? (
            <Note tone="sky">
              <strong className="font-semibold">Ghi chú của giám sát viên:</strong>{' '}
              {request.reviewNote}
            </Note>
          ) : null}

          {isSuggestion ? (
            <Note tone="sky">
              Giám sát viên đề xuất tham vấn viên này cho bạn. Bạn có thể đồng ý hoặc từ chối. Nếu
              từ chối, bạn vẫn có thể gửi yêu cầu tới tham vấn viên khác.
            </Note>
          ) : null}

          {isApproved ? (
            <Note tone="emerald">
              Yêu cầu đã được giám sát viên duyệt. Bạn có thể bắt đầu chat với {displayName} ngay.
            </Note>
          ) : null}

          {request?.status === 'pending' && !fromSupervisor ? (
            <Note tone="amber">
              Đang chờ giám sát viên duyệt. Tham vấn viên sẽ không tự nhận bạn trước khi có quyết
              định này.
            </Note>
          ) : null}

          {request.declineReason ? (
            <Note tone="rose">
              <strong className="font-semibold">Lý do từ chối:</strong> {request.declineReason}
            </Note>
          ) : null}

          {request.terminateReason && request.status === 'terminated' ? (
            <Note>
              <strong className="font-semibold">Lý do ngắt kết nối:</strong>{' '}
              {request.terminateReason}
            </Note>
          ) : null}

          {request.status === 'declined' ? (
            <Note tone="amber">
              Sau từ chối, bạn được gửi lại tối đa 2 lần cho cùng tham vấn viên, cách quyết định từ
              chối ít nhất 24 giờ. Xem hồ sơ để kiểm tra lượt còn lại hoặc trao đổi với giám sát
              viên.
            </Note>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {isApproved ? (
              <Button
                variant="brand"
                size="sm"
                disabled={isOpeningChat}
                onClick={() => onOpenChat?.(request.counselorId)}
              >
                {isOpeningChat ? 'Đang mở…' : 'Mở cuộc trò chuyện'}
              </Button>
            ) : null}
            {isSuggestion ? (
              <>
                <Button
                  variant="brand"
                  size="sm"
                  onClick={() => onAcceptSuggestion(request.id)}
                  disabled={suggestionBusy}
                  data-testid="client-accept-suggestion"
                >
                  {isAcceptingSuggestion ? 'Đang xác nhận…' : 'Đồng ý'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRejectSuggestion(request.id)}
                  disabled={suggestionBusy}
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  data-testid="client-reject-suggestion"
                >
                  {isRejectingSuggestion ? 'Đang từ chối…' : 'Từ chối'}
                </Button>
              </>
            ) : null}

            {!isSuggestion && request.counselorId ? (
              <Link to={`/client/counselors/${request.counselorId}`}>
                <Button variant="outline" size="sm">
                  Hồ sơ
                </Button>
              </Link>
            ) : null}

            {request?.status === 'pending' || isSuggestion ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={onOpenSupervision}
                data-testid="client-open-supervision"
              >
                Trao đổi với giám sát
              </Button>
            ) : null}

            {canCancel ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onCancel(request.id)}
                disabled={isCancelling}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                {isCancelling ? 'Đang huỷ…' : 'Huỷ'}
              </Button>
            ) : null}
            {canTerminate ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onTerminate(request.id, displayName)}
                disabled={isTerminating}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                {isTerminating ? 'Đang ngắt…' : 'Ngắt kết nối'}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  )
}
