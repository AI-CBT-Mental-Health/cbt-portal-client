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

import { ArrowRight, Check, Loader2, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { avatarColor, avatarInitials } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import {
  explainCreateError,
  useCreateConnectionRequest,
  useMyConnectionRequests,
  filterPending,
} from '@/features/connection-requests/data/useConnectionRequests'
import { getCurrentUser } from '@/stores/authStore'

import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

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

  if (!counselor) return null
  if (!open) return null

  if (!isClient) {
    return (
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (!next) onClose?.()
        }}
      >
        <SheetContent
          side="right"
          showCloseButton={false}
          className="w-full max-w-md gap-0 bg-white p-0 sm:max-w-md"
        >
          <SheetHeader className="flex-row items-center justify-between border-b border-slate-200 px-5 py-4">
            <SheetTitle className="text-[15px] font-medium text-slate-900">
              Yêu cầu kết nối
            </SheetTitle>
            <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Đóng">
              <X aria-hidden="true" />
            </Button>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-5">
            <p className="text-[13px] text-slate-500">
              Tính năng này chỉ dành cho tài khoản bệnh nhân.
            </p>
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose?.()
      }}
    >
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full max-w-md gap-0 bg-white p-0 sm:max-w-md"
      >
        {/* ─── Header ─── */}
        <SheetHeader className="flex-row items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-[16px] font-medium text-slate-900">
              Yêu cầu kết nối
            </SheetTitle>
            <SheetDescription className="mt-0.5 text-[12px]">
              Gửi đến {counselor.fullName}
              {counselor.title ? ` — ${counselor.title}` : ''}
            </SheetDescription>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Đóng">
            <X aria-hidden="true" />
          </Button>
        </SheetHeader>

        {/* ─── Content ─── */}
        <div className="flex-1 overflow-y-auto">
          <RequestConnectionForm counselor={counselor} onClose={onClose} />
        </div>
      </SheetContent>
    </Sheet>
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
      setErrorMsg(
        `Bạn đã gửi tối đa ${MAX_PENDING} yêu cầu đang chờ. Vui lòng huỷ bớt hoặc chờ phản hồi trước khi gửi thêm.`,
      )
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
          <Check className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
        </div>
        <h3 className="mt-5 text-[20px] font-medium text-slate-900">Đã gửi yêu cầu</h3>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
          Yêu cầu kết nối đã được gửi đến <strong>{counselor.fullName}</strong>. Tham vấn viên sẽ
          phản hồi trong thời gian sớm nhất.
        </p>
        <Button
          variant="outline"
          onClick={onClose}
          className="mt-8 h-10 w-full border-slate-900 text-[13px] text-slate-900 hover:bg-slate-900 hover:text-white"
        >
          Đóng
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="px-5 py-5">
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
          <div className="text-[16px] font-medium text-slate-900">{counselor.fullName}</div>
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
              Bạn đã gửi tối đa {MAX_PENDING} yêu cầu đang chờ. Vui lòng vào mục{' '}
              <em>Yêu cầu của tôi</em> để huỷ bớt trước khi gửi yêu cầu mới.
            </>
          ) : (
            <>
              Bạn có thể gửi thêm <strong>{remaining}</strong> yêu cầu nữa (tối đa {MAX_PENDING} yêu
              cầu đang chờ cùng lúc). Yêu cầu nào được chấp nhận trước sẽ là tham vấn viên chính;
              các yêu cầu còn lại tự động được huỷ.
            </>
          )}
        </div>
      </div>

      {/* ─── Message ─── */}
      <div className="mt-5">
        <Label htmlFor="conn-message" className="text-[11px] font-medium text-slate-500">
          Lời nhắn cho tham vấn viên
          <span className="ml-1 text-slate-400">(tuỳ chọn)</span>
        </Label>
        <Textarea
          id="conn-message"
          className="mt-1.5 min-h-[96px] resize-y rounded-none text-[14px] leading-relaxed"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={1000}
          placeholder="Chia sẻ ngắn gọn về vấn đề bạn đang gặp, mong muốn, hoặc khung giờ thuận tiện..."
        />
        <p className="mt-1.5 text-[11px] text-slate-400">{message.length}/1000 ký tự</p>
      </div>

      {/* ─── Proposed time ─── */}
      <div className="mt-4">
        <Label htmlFor="conn-proposed" className="text-[11px] font-medium text-slate-500">
          Khung giờ mong muốn
          <span className="ml-1 text-slate-400">(tuỳ chọn)</span>
        </Label>
        <Input
          id="conn-proposed"
          type="datetime-local"
          className="mt-1.5 h-10 rounded-none text-[14px]"
          value={proposedAt}
          onChange={(e) => setProposedAt(e.target.value)}
        />
        <p className="mt-1.5 text-[11px] text-slate-400">
          Tham vấn viên sẽ xem xét và đề xuất lịch cụ thể khi chấp nhận.
        </p>
      </div>

      {/* ─── Error ─── */}
      {errorMsg && (
        <div className="mt-4 border border-rose-200 p-3 text-[13px] text-rose-700">{errorMsg}</div>
      )}

      {/* ─── Actions ─── */}
      <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5">
        <Button
          variant="outline"
          type="button"
          onClick={onClose}
          disabled={createMutation.isPending}
          className="h-10 border-slate-300 px-5 text-[13px] font-medium text-slate-600 hover:border-slate-900 hover:text-slate-900 disabled:opacity-40"
        >
          Huỷ bỏ
        </Button>
        <Button
          type="submit"
          disabled={createMutation.isPending || remaining <= 0}
          className="h-10 gap-2 border-2 border-slate-900 bg-slate-900 px-6 text-[13px] font-medium text-white hover:border-brand-700 hover:bg-brand-700 disabled:opacity-40"
        >
          {createMutation.isPending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Đang gửi…
            </>
          ) : (
            <>
              Gửi yêu cầu
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
