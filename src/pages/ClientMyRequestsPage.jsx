import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import { Button } from '@/components/ui'
import { formatDateTime } from '@/core/format'
import { useCreateSupervisionThread } from '@/features/chat/data/useChatSocket'
import {
  filterPending,
  useCancelConnectionRequest,
  useClientAcceptSuggestion,
  useClientRejectSuggestion,
  useMyConnectionRequests,
  useTerminateConnectionRequest,
} from '@/features/connection-requests/data/useConnectionRequests'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { useActiveThreadStore } from '@/stores/activeThreadStore'

/**
 * ClientMyRequestsPage — bệnh nhân quản lý các yêu cầu kết nối đã gửi.
 *
 * Design: editorial table of contents — mỗi request là 1 row với status
 * indicator trái, tên counselor, dates ở giữa, actions phải. Sắp xếp theo
 * status (pending → accepted → declined/cancelled/terminated).
 *
 * Phase D — luồng duyệt của supervisor:
 *  - `pending` + `origin='client'` → đang chờ giám sát viên duyệt.
 *  - `approved` → giám sát viên đã duyệt, bệnh nhân đã được gán bác sĩ.
 *  - `awaiting_client` + `origin='supervisor'` → giám sát viên đề xuất bác sĩ
 *    khác, chờ bệnh nhân đồng ý / từ chối.
 */
const STATUS_META = {
  pending: { label: 'Đang chờ', tone: '#d97706', dot: '#d97706' },
  approved: { label: 'Đã được duyệt', tone: '#059669', dot: '#059669' },
  awaiting_client: { label: 'Chờ bạn xác nhận', tone: '#0284c7', dot: '#0284c7' },
  accepted: { label: 'Đã chấp nhận', tone: '#059669', dot: '#059669' },
  declined: { label: 'Bị từ chối', tone: '#dc2626', dot: '#dc2626' },
  cancelled: { label: 'Đã huỷ', tone: '#64748b', dot: '#94a3b8' },
  terminated: { label: 'Đã ngắt kết nối', tone: '#64748b', dot: '#94a3b8' },
}

const PENDING_LIMIT = 3

export function ClientMyRequestsPage() {
  const { data, isLoading, isError, refetch } = useMyConnectionRequests()
  const cancelMutation = useCancelConnectionRequest()
  const terminateMutation = useTerminateConnectionRequest()
  const acceptSuggestion = useClientAcceptSuggestion()
  const rejectSuggestion = useClientRejectSuggestion()
  const createSupervisionThread = useCreateSupervisionThread()
  const setActiveThread = useActiveThreadStore((s) => s.setActiveThread)
  const pushToast = useToastStore((s) => s.push)
  const navigate = useNavigate()

  const requests = useMemo(() => data?.requests ?? [], [data])

  // Sắp xếp: cần bệnh nhân hành động trước (awaiting_client), rồi pending
  // (chờ giám sát duyệt), rồi approved/accepted, cuối cùng là đã đóng.
  const sorted = useMemo(() => {
    const order = {
      awaiting_client: 0,
      pending: 1,
      approved: 2,
      accepted: 3,
      declined: 4,
      cancelled: 5,
      terminated: 6,
    }
    return [...requests].sort((a, b) => {
      const oa = order[a?.status] ?? 99
      const ob = order[b?.status] ?? 99
      if (oa !== ob) return oa - ob
      return new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0)
    })
  }, [requests])

  const pendingCount = filterPending(requests).length
  const awaitingCount = sorted.filter((r) => r?.status === 'awaiting_client').length
  const acceptedCount = sorted.filter(
    (r) => r?.status === 'accepted' || r?.status === 'approved',
  ).length
  const closedCount = sorted.filter((r) => ['declined', 'cancelled', 'terminated'].includes(r?.status)).length

  const handleCancel = async (id) => {
    if (!window.confirm('Bạn có chắc muốn huỷ yêu cầu kết nối này?')) return
    try {
      await cancelMutation.mutateAsync({ id })
    } catch (err) {
      window.alert(err?.message || 'Không thể huỷ yêu cầu, vui lòng thử lại.')
    }
  }

  const handleTerminate = async (id, displayName) => {
    const reason = window.prompt(
      `Bạn đang ngắt kết nối với ${displayName}.\n` +
        'Bạn có thể chia sẻ lý do (không bắt buộc) — giúp hệ thống hỗ trợ tốt hơn:',
    )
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

  /**
   * Phase D — client đồng ý với đề xuất của giám sát viên.
   * Server set `status='accepted'` + gán bác sĩ + mở chat thread.
   */
  const handleAcceptSuggestion = async (id) => {
    try {
      await acceptSuggestion.mutateAsync({ id })
      pushToast('success', 'Đã đồng ý — bạn được kết nối với tham vấn viên mới.')
    } catch (err) {
      pushToast('error', err?.message || 'Không thể xác nhận đề xuất, vui lòng thử lại.')
    }
  }

  /** Phase D — client từ chối đề xuất của giám sát viên. */
  const handleRejectSuggestion = async (id) => {
    if (!window.confirm('Bạn có chắc muốn từ chối tham vấn viên này?')) return
    try {
      await rejectSuggestion.mutateAsync({ id })
      pushToast('info', 'Đã từ chối đề xuất. Bạn có thể gửi yêu cầu tới tham vấn viên khác.')
    } catch (err) {
      pushToast('error', err?.message || 'Không thể từ chối đề xuất, vui lòng thử lại.')
    }
  }

  /**
   * Mở kênh giám sát để trao đổi với giám sát viên (Phase C).
   * Client chưa làm đánh giá -> BE trả 422 -> hiện toast hướng dẫn.
   */
  const handleOpenSupervision = async () => {
    try {
      const thread = await createSupervisionThread.mutateAsync()
      if (thread) {
        setActiveThread({
          threadId: thread.id,
          clientId: thread.clientId,
          clientAlias: thread.clientAlias,
        })
      }
      navigate('/client/chat')
    } catch (err) {
      pushToast(
        'error',
        err?.response?.data?.message ??
          err?.message ??
          'Không mở được kênh giám sát. Vui lòng thử lại sau.',
      )
    }
  }

  return (
    <div className="relative">
      <style>{`
        @keyframes ed-rise {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ed-fade {
          from { opacity: 0; } to { opacity: 1; }
        }
        .ed-rise { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade { animation: ed-fade 0.6s ease-out both; }
        .ed-divider {
          background: linear-gradient(to bottom, transparent 0, rgba(15,23,42,0.08) 12%, rgba(15,23,42,0.08) 88%, transparent 100%);
        }
      `}</style>

      <div className="mx-auto max-w-4xl">
        {/* ─── Editorial header ─── */}
        <section className="ed-rise pb-8">
          <div className="mb-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
            <span className="h-px w-6 bg-slate-400" />
            <span>Yêu cầu · {requests.length} tổng</span>
          </div>

          <h1
            className="text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Yêu cầu
            <br />
            <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
              của tôi
            </em>.
          </h1>

          <p
            className="ed-fade mt-5 max-w-2xl text-[15px] leading-relaxed text-slate-600"
            style={{ animationDelay: '180ms' }}
          >
            Theo dõi trạng thái các yêu cầu kết nối tới tham vấn viên. Bạn có
            thể gửi tối đa {PENDING_LIMIT} yêu cầu đang chờ cùng lúc.
          </p>
        </section>

        {/* ─── Stats row ─── */}
        <section
          className="ed-fade mb-10 grid grid-cols-2 gap-px border-y border-slate-200 sm:grid-cols-4"
          style={{ animationDelay: '240ms' }}
        >
          <div className="py-5 pr-4">
            <div
              className="text-3xl font-medium leading-none text-slate-900 tabular-nums"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {pendingCount}
              <span className="ml-1 text-base text-slate-400">/ {PENDING_LIMIT}</span>
            </div>
            <div className="mt-1.5 text-[11px] uppercase tracking-[0.16em] text-slate-400">
              Đang chờ
            </div>
          </div>
          <div className="py-5 px-4">
            <div
              className="text-3xl font-medium leading-none text-slate-900 tabular-nums"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {awaitingCount}
            </div>
            <div className="mt-1.5 text-[11px] uppercase tracking-[0.16em] text-slate-400">
              Chờ bạn xác nhận
            </div>
          </div>
          <div className="py-5 px-4 sm:pl-4">
            <div
              className="text-3xl font-medium leading-none text-slate-900 tabular-nums"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {acceptedCount}
            </div>
            <div className="mt-1.5 text-[11px] uppercase tracking-[0.16em] text-slate-400">
              Đã chấp nhận
            </div>
          </div>
          <div className="py-5 pl-4">
            <div
              className="text-3xl font-medium leading-none text-slate-900 tabular-nums"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {closedCount}
            </div>
            <div className="mt-1.5 text-[11px] uppercase tracking-[0.16em] text-slate-400">
              Đã đóng
            </div>
          </div>
        </section>

        {/* ─── Cap warning ─── */}
        {pendingCount >= PENDING_LIMIT && (
          <div
            className="ed-fade mb-8 border-l-4 border-rose-500 bg-rose-50/70 px-5 py-4"
            style={{ animationDelay: '280ms' }}
          >
            <p className="text-[13px] font-medium text-rose-800">
              Bạn đã đạt giới hạn {PENDING_LIMIT} yêu cầu đang chờ.{' '}
              <span className="text-rose-700/80">
                Vui lòng huỷ bớt một yêu cầu bên dưới trước khi gửi yêu cầu mới.
              </span>
            </p>
          </div>
        )}

        {/* ─── CTA find more ─── */}
        <section
          className="ed-rise mb-10 flex flex-wrap items-baseline justify-between gap-3 border-b border-slate-200 pb-2"
          style={{ animationDelay: '300ms' }}
        >
          <h2
            className="text-[28px] font-medium leading-[1.1] tracking-[-0.015em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Tất cả yêu cầu
          </h2>
          <Link to="/client/counselors">
            <Button variant="outline" size="sm">
              Tìm thêm tham vấn viên
            </Button>
          </Link>
        </section>

        {/* ─── Request list ─── */}
        <section>
          {isLoading ? (
            <p className="py-10 text-center text-[14px] text-slate-500">Đang tải…</p>
          ) : isError ? (
            <div className="border-l-4 border-rose-500 bg-rose-50/70 px-5 py-4 text-[13px] text-rose-700">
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
            // Khung cuộn phân trang (ScrollView): chiều cao CỐ ĐỊNH + scroll
            // snap dọc → mỗi lần cuộn dừng đúng đầu 1 trang, không cắt dở row.
            //
            // `role="list"`: Tailwind v4 preflight đặt `list-style: none` cho
            // `ol`/`ul` → Safari và một số AT coi `<ol>` không còn là list,
            // mất ngữ nghĩa "danh sách" trong accessibility tree.
            <ScrollView
              label="Danh sách yêu cầu kết nối"
              items={sorted}
              renderPage={(pageItems, _pageIndex, offset) => (
                <ol className="border-t border-slate-200" role="list">
                  {pageItems.map((r, i) => (
                    <RequestRow
                      key={r.id}
                      request={r}
                      index={offset + i}
                      onCancel={handleCancel}
                      onTerminate={handleTerminate}
                      onAcceptSuggestion={handleAcceptSuggestion}
                      onRejectSuggestion={handleRejectSuggestion}
                      onOpenSupervision={handleOpenSupervision}
                      isCancelling={
                        cancelMutation.isPending &&
                        cancelMutation.variables?.id === r.id
                      }
                      isTerminating={
                        terminateMutation.isPending &&
                        terminateMutation.variables?.id === r.id
                      }
                      isAcceptingSuggestion={
                        acceptSuggestion.isPending &&
                        acceptSuggestion.variables?.id === r.id
                      }
                      isRejectingSuggestion={
                        rejectSuggestion.isPending &&
                        rejectSuggestion.variables?.id === r.id
                      }
                    />
                  ))}
                </ol>
              )}
            />
          )}
        </section>
      </div>
    </div>
  )
}

/* ──────────── Request row ──────────── */
function RequestRow({
  request,
  index,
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
  /** Phase D — đề xuất của giám sát viên, chờ bệnh nhân quyết định. */
  const isSuggestion = request?.status === 'awaiting_client'
  /** Phase D — giám sát viên đã duyệt, bệnh nhân đã được gán bác sĩ. */
  const isApproved = request?.status === 'approved'
  /** Yêu cầu do giám sát viên đề xuất (origin='supervisor'). */
  const fromSupervisor = request?.origin === 'supervisor'

  // Initials
  const initials = displayName
    .split(' ')
    .slice(-2)
    .map((s) => s.charAt(0))
    .join('')
    .toUpperCase()

  return (
    <li
      role="listitem"
      className="ed-rise border-b border-slate-200"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="grid gap-4 py-6 sm:grid-cols-12 sm:items-start sm:gap-6">
        {/* Status indicator — vertical bar màu + dot */}
        <div className="flex items-center gap-3 sm:col-span-3 sm:flex-col sm:items-start sm:gap-1.5">
          <div
            className="hidden h-12 w-1 sm:block"
            style={{ backgroundColor: meta.tone }}
            aria-hidden="true"
          />
          <div>
            <div
              className="text-[10px] font-medium uppercase tracking-[0.2em]"
              style={{ color: meta.tone }}
            >
              {meta.label}
            </div>
            <div className="text-[11px] text-slate-400">
              {formatDateTime(request.createdAt)}
            </div>
          </div>
        </div>

        {/* Counselor + message */}
        <div className="sm:col-span-6">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold"
              style={{ backgroundColor: '#f1f5f9', color: '#475569' }}
            >
              {initials}
            </div>
            <div>
              <h3
                className="text-[17px] font-medium text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {displayName}
              </h3>
              {request.proposedAt && (
                <p className="text-[12px] text-slate-500">
                  Đề xuất: {formatDateTime(request.proposedAt)}
                </p>
              )}
              {fromSupervisor && (
                <p className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
                  Giám sát viên đề xuất
                </p>
              )}
            </div>
          </div>

          {request.message && (
            <p
              className="mt-3 border-l-2 border-slate-200 pl-3 text-[14px] leading-relaxed text-slate-600"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              "{request.message}"
            </p>
          )}

          {/* Phase D — lý do giám sát viên đưa ra (áp cho cả đề xuất lẫn từ chối) */}
          {request.reviewNote && (
            <div className="mt-3 border-l-2 border-sky-300 pl-3 text-[12px] leading-relaxed text-slate-600">
              <strong className="text-slate-700">Ghi chú của giám sát viên:</strong>{' '}
              {request.reviewNote}
            </div>
          )}

          {/* Phase D — chờ bệnh nhân xác nhận đề xuất */}
          {isSuggestion && (
            <div className="mt-3 border-l-4 border-sky-500 bg-sky-50/70 px-4 py-3 text-[13px] leading-relaxed text-sky-900">
              Giám sát viên đề xuất tham vấn viên này cho bạn. Bạn có thể đồng ý
              hoặc từ chối — nếu từ chối, bạn vẫn có thể gửi yêu cầu tới tham vấn
              viên khác.
            </div>
          )}

          {/* Phase D — đã được giám sát viên duyệt */}
          {isApproved && (
            <div className="mt-3 border-l-4 border-emerald-500 bg-emerald-50/70 px-4 py-3 text-[13px] leading-relaxed text-emerald-900">
              Yêu cầu đã được giám sát viên duyệt. Bạn có thể bắt đầu chat với{' '}
              {displayName} ngay.
            </div>
          )}

          {/* Phase D — đang chờ giám sát viên duyệt */}
          {request?.status === 'pending' && !fromSupervisor && (
            <div className="mt-3 border-l-2 border-amber-300 pl-3 text-[12px] leading-relaxed text-slate-600">
              Đang chờ giám sát viên duyệt — tham vấn viên sẽ không tự nhận bạn
              trước khi có quyết định này.
            </div>
          )}

          {request.declineReason && (
            <div className="mt-3 text-[12px] text-rose-700">
              <strong>Lý do từ chối:</strong> {request.declineReason}
            </div>
          )}

          {request.terminateReason && request.status === 'terminated' && (
            <div className="mt-3 text-[12px] text-slate-700">
              <strong>Lý do ngắt kết nối:</strong> {request.terminateReason}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:col-span-3 sm:justify-end">
          {isSuggestion && (
            <>
              <Button
                variant="brand"
                size="sm"
                onClick={() => onAcceptSuggestion(request.id)}
                disabled={isAcceptingSuggestion || isRejectingSuggestion}
                data-testid="client-accept-suggestion"
              >
                {isAcceptingSuggestion ? 'Đang xác nhận…' : 'Đồng ý'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onRejectSuggestion(request.id)}
                disabled={isAcceptingSuggestion || isRejectingSuggestion}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                data-testid="client-reject-suggestion"
              >
                {isRejectingSuggestion ? 'Đang từ chối…' : 'Từ chối'}
              </Button>
            </>
          )}

          {!isSuggestion && request.counselorId && (
            <Link to={`/client/counselors/${request.counselorId}`}>
              <Button variant="outline" size="sm">
                Hồ sơ
              </Button>
            </Link>
          )}

          {/* Phase D — mở kênh giám sát để trao đổi */}
          {(request?.status === 'pending' || isSuggestion) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenSupervision}
              data-testid="client-open-supervision"
            >
              Trao đổi với giám sát
            </Button>
          )}

          {canCancel && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onCancel(request.id)}
              disabled={isCancelling}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              {isCancelling ? 'Đang huỷ…' : 'Huỷ'}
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
              {isTerminating ? 'Đang ngắt…' : 'Ngắt kết nối'}
            </Button>
          )}
        </div>
      </div>
    </li>
  )
}

function EmptyState() {
  return (
    <div className="ed-fade border-y border-slate-200 py-16 text-center">
      <p
        className="text-[22px] font-medium text-slate-400"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        Chưa có yêu cầu nào.
      </p>
      <p className="mt-2 text-[14px] text-slate-500">
        Khám phá hồ sơ tham vấn viên và gửi yêu cầu kết nối đầu tiên.
      </p>
      <Link to="/client/counselors" className="mt-6 inline-block">
        <Button variant="brand">Tìm tham vấn viên</Button>
      </Link>
    </div>
  )
}
