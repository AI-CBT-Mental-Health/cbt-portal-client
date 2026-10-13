/**
 * RequestConnectionModal — editorial drawer form để client gửi yêu cầu kết nối.
 *
 * Design: editorial, đồng bộ với CounselorDetailPage editorial style.
 * - Newsreader serif cho heading, Inter cho body/input
 * - Ruler separator giữa sections, no box shadow
 * - Outline inputs, no border-radius on form fields
 * - Primary CTA outline style nhất quán
 *
 * @file features/connection-requests/ui/RequestConnectionModal.jsx
 */

import { useEffect, useMemo, useState } from 'react'

import { avatarColor, avatarInitials } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import {
  explainCreateError,
  useCreateConnectionRequest,
  useMyConnectionRequests,
  filterPending,
} from '@/features/connection-requests/data/useConnectionRequests'
import { getCurrentUser } from '@/stores/authStore'

/** Số yêu cầu pending tối đa. */
const MAX_PENDING = 3

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {object} props.counselor — shape từ `useCounselor(id)`
 */
export function RequestConnectionModal({ open, onClose, counselor }) {
  const user = getCurrentUser()
  const isClient = user?.role === 'client'

  // Escape key closes drawer
  useEffect(() => {
    if (!open) return undefined
    const handler = (e) => { if (e.key === 'Escape') onClose?.() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!counselor) return null
  if (!open) return null

  if (!isClient) {
    return (
      <div className="fixed inset-0 z-50 flex justify-end">
        <button type="button" onClick={onClose} className="absolute inset-0 bg-black/40" aria-label="Đóng" />
        <aside className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-drawer-in">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-[15px] font-medium text-slate-900" style={{ fontFamily: 'var(--font-serif)' }}>
              Yêu cầu kết nối
            </h2>
            <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-900" aria-label="Đóng">
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 4L4 12M4 4l8 8" />
              </svg>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-5">
            <p className="text-[13px] text-slate-500">Tính năng này chỉ dành cho tài khoản bệnh nhân.</p>
          </div>
        </aside>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng overlay"
        className="absolute inset-0 z-0 cursor-default bg-black/40 backdrop-blur-[2px]"
      />
      <aside
        role="dialog"
        aria-modal="true"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-drawer-in"
      >
        {/* ─── Header ─── */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2
              className="text-[16px] font-medium text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Yêu cầu kết nối
            </h2>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Gửi đến {counselor.fullName}
              {counselor.title ? ` — ${counselor.title}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center text-slate-400 transition hover:text-slate-900"
            aria-label="Đóng"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 4L4 12M4 4l8 8" />
            </svg>
          </button>
        </div>

        {/* ─── Content ─── */}
        <div className="flex-1 overflow-y-auto">
          <RequestConnectionForm counselor={counselor} onClose={onClose} />
        </div>
      </aside>
    </div>
  )
}

/**
 * Form nội dung — được reset bằng `key` mỗi khi counselor thay đổi hoặc drawer mở lại.
 */
function RequestConnectionForm({ counselor, onClose }) {
  const [message, setMessage] = useState('')
  const [proposedAt, setProposedAt] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [success, setSuccess] = useState(false)

  const { data: myReqData } = useMyConnectionRequests()
  const pendingCount = useMemo(() => filterPending(myReqData?.requests).length, [myReqData])
  const remaining = MAX_PENDING - pendingCount

  const createMutation = useCreateConnectionRequest()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    if (remaining <= 0) {
      setErrorMsg(`Bạn đã gửi tối đa ${MAX_PENDING} yêu cầu đang chờ. Vui lòng huỷ bớt hoặc chờ phản hồi trước khi gửi thêm.`)
      return
    }
    try {
      await createMutation.mutateAsync({
        counselorId: counselor.id,
        message: message.trim() || null,
        proposedAt: proposedAt ? new Date(proposedAt).toISOString() : null,
      })
      setSuccess(true)
    } catch (err) {
      setErrorMsg(explainCreateError(err))
    }
  }

  if (success) {
    return (
      <div className="flex flex-col px-5 py-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center border border-slate-200 text-slate-500">
          <svg viewBox="0 0 24 24" className="h-7 w-7 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <h3
          className="mt-5 text-[20px] font-medium text-slate-900"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Đã gửi yêu cầu
        </h3>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
          Yêu cầu kết nối đã được gửi đến <strong>{counselor.fullName}</strong>.
          Tham vấn viên sẽ phản hồi trong thời gian sớm nhất.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-8 inline-flex h-10 items-center justify-center border border-slate-900 text-[13px] font-medium text-slate-900 transition hover:bg-slate-900 hover:text-white"
        >
          Đóng
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="px-5 py-5">
      <style>{`
        .conn-input {
          display: block;
          width: 100%;
          border: 1px solid #cbd5e1;
          padding: 8px 12px;
          font-size: 14px;
          color: #1e293b;
          background: white;
          outline: none;
          transition: border-color 0.15s;
          border-radius: 0;
          -webkit-appearance: none;
        }
        .conn-input:focus {
          border-color: #475569;
        }
        .conn-input::placeholder {
          color: #94a3b8;
        }
        textarea.conn-input {
          resize: vertical;
          min-height: 96px;
          line-height: 1.6;
        }
        .conn-label {
          display: block;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #64748b;
          margin-bottom: 6px;
        }
      `}</style>

      {/* ─── Counselor avatar + name ─── */}
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        {counselor.avatar ? (
          <img
            src={toCdnUrl(counselor.avatar, { w: 80, h: 80, crop: 'fill', gravity: 'face' })}
            alt={counselor.fullName}
            className="h-12 w-12 rounded-full object-cover"
          />
        ) : (
          <div
            className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-semibold text-white"
            style={{ backgroundColor: avatarColor(counselor.fullName) }}
          >
            {avatarInitials(counselor.fullName)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div
            className="text-[16px] font-medium text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {counselor.fullName}
          </div>
          {counselor.specialty?.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {counselor.specialty.slice(0, 3).map((s) => (
                <span
                  key={s}
                  className="border border-slate-300 px-2 py-0.5 text-[11px] text-slate-600"
                >
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ─── Pending quota ─── */}
      <div className="mt-4">
        <div
          className={
            remaining <= 0
              ? 'border border-rose-200 p-3 text-[12px] leading-relaxed text-rose-700'
              : 'border border-slate-200 p-3 text-[12px] leading-relaxed text-slate-600'
          }
        >
          {remaining <= 0 ? (
            <>
              Bạn đã gửi tối đa {MAX_PENDING} yêu cầu đang chờ. Vui lòng vào
              mục <em>Yêu cầu của tôi</em> để huỷ bớt trước khi gửi yêu cầu mới.
            </>
          ) : (
            <>
              Bạn có thể gửi thêm <strong>{remaining}</strong> yêu cầu nữa
              (tối đa {MAX_PENDING} yêu cầu đang chờ cùng lúc). Yêu cầu nào
              được chấp nhận trước sẽ là tham vấn viên chính; các yêu cầu
              còn lại tự động được huỷ.
            </>
          )}
        </div>
      </div>

      {/* ─── Message ─── */}
      <div className="mt-5">
        <label htmlFor="conn-message" className="conn-label">
          Lời nhắn cho tham vấn viên
          <span className="ml-1 normal-case tracking-normal text-slate-400">(tuỳ chọn)</span>
        </label>
        <textarea
          id="conn-message"
          className="conn-input"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={1000}
          placeholder="Chia sẻ ngắn gọn về vấn đề bạn đang gặp, mong muốn, hoặc khung giờ thuận tiện..."
        />
        <p className="mt-1.5 text-[11px] text-slate-400">{message.length}/1000 ký tự</p>
      </div>

      {/* ─── Proposed time ─── */}
      <div className="mt-4">
        <label htmlFor="conn-proposed" className="conn-label">
          Khung giờ mong muốn
          <span className="ml-1 normal-case tracking-normal text-slate-400">(tuỳ chọn)</span>
        </label>
        <input
          id="conn-proposed"
          type="datetime-local"
          className="conn-input"
          value={proposedAt}
          onChange={(e) => setProposedAt(e.target.value)}
        />
        <p className="mt-1.5 text-[11px] text-slate-400">
          Tham vấn viên sẽ xem xét và đề xuất lịch cụ thể khi chấp nhận.
        </p>
      </div>

      {/* ─── Error ─── */}
      {errorMsg && (
        <div className="mt-4 border border-rose-200 p-3 text-[13px] text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* ─── Actions ─── */}
      <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5">
        <button
          type="button"
          onClick={onClose}
          disabled={createMutation.isPending}
          className="inline-flex h-10 items-center border border-slate-300 px-5 text-[13px] font-medium text-slate-600 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-40"
        >
          Huỷ bỏ
        </button>
        <button
          type="submit"
          disabled={createMutation.isPending || remaining <= 0}
          className="inline-flex h-10 items-center gap-2 border-2 border-slate-900 bg-slate-900 px-6 text-[13px] font-medium text-white transition hover:bg-brand-700 hover:border-brand-700 disabled:opacity-40"
        >
          {createMutation.isPending ? (
            <>
              <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeOpacity="0.25" />
                <path d="M12 3a9 9 0 019 9" />
              </svg>
              Đang gửi…
            </>
          ) : (
            <>
              Gửi yêu cầu
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </>
          )}
        </button>
      </div>
    </form>
  )
}
