import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui'
import { formatDateTime } from '@/core/format'
import {
  filterPending,
  useCancelConnectionRequest,
  useMyConnectionRequests,
  useTerminateConnectionRequest,
} from '@/features/connection-requests/data/useConnectionRequests'

/**
 * ClientMyRequestsPage — bệnh nhân quản lý các yêu cầu kết nối đã gửi.
 *
 * Design: editorial table of contents — mỗi request là 1 row với status
 * indicator trái, tên counselor, dates ở giữa, actions phải. Sắp xếp theo
 * status (pending → accepted → declined/cancelled/terminated).
 */
const STATUS_META = {
  pending: { label: 'Đang chờ', tone: '#d97706', dot: '#d97706' },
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

  const requests = useMemo(() => data?.requests ?? [], [data])

  // Sắp xếp: pending trước, rồi accepted, rồi declined/cancelled/terminated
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
  const acceptedCount = sorted.filter((r) => r?.status === 'accepted').length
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
          className="ed-fade mb-10 grid grid-cols-3 gap-px border-y border-slate-200"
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
            <ol className="border-t border-slate-200">
              {sorted.map((r, i) => (
                <RequestRow
                  key={r.id}
                  request={r}
                  index={i}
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
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}

/* ──────────── Request row ──────────── */
function RequestRow({ request, index, onCancel, onTerminate, isCancelling, isTerminating }) {
  const meta = STATUS_META[request?.status] || STATUS_META.pending
  const displayName = request?.counselorName || `Tham vấn viên #${request.counselorId}`
  const canCancel = request?.status === 'pending'
  const canTerminate = request?.status === 'accepted'

  // Initials
  const initials = displayName
    .split(' ')
    .slice(-2)
    .map((s) => s.charAt(0))
    .join('')
    .toUpperCase()

  return (
    <li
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
        <div className="flex shrink-0 items-center gap-2 sm:col-span-3 sm:justify-end">
          {request.counselorId && (
            <Link to={`/client/counselors/${request.counselorId}`}>
              <Button variant="outline" size="sm">
                Hồ sơ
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
