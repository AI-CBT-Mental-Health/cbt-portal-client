/**
 * RequestConnectionModal — drawer form để client gửi yêu cầu kết nối tới 1
 * counselor cụ thể (xem ADR-001 §4.2).
 *
 * Phase 2 scope: chỉ thu thập `message` (tuỳ chọn) + `proposedAt` (tuỳ chọn).
 * Phase 4 sẽ bổ sung UI chỉnh slot LLM đề xuất sau khi counselor accept.
 *
 * Lưu ý nghiệp vụ:
 *  - Hard cap MAX_PENDING_PER_CLIENT = 3 ở BE. FE không block UI — để user
 *    bấm gửi rồi mới hiện toast lỗi 409 (tránh validation không chính xác
 *    khi user vừa huỷ request ở tab khác).
 *  - Nếu counselor đã từng decline client này, BE trả `COUNSELOR_DECLINED` —
 *    FE hiển thị message rõ ràng, không phải lỗi hệ thống.
 *  - Sau khi tạo thành công, BE tự tạo Alert cho counselor → counselor sẽ
 *    thấy trong inbox ở Phase 3.
 *
 * @file features/connection-requests/ui/RequestConnectionModal.jsx
 */

import { Calendar, CheckCircle2, Loader2, MessageSquare, Send } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Badge, Button, Input, Label, Textarea, Drawer } from '@/components/ui'
import { avatarColor, avatarInitials } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import {
  explainCreateError,
  useCreateConnectionRequest,
  useMyConnectionRequests,
  filterPending,
} from '@/features/connection-requests/data/useConnectionRequests'
import { getCurrentUser } from '@/stores/authStore'

/** Số yêu cầu pending tối đa — phải khớp `MAX_PENDING_PER_CLIENT` ở BE. */
const MAX_PENDING = 3

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {object} props.counselor — shape từ `useCounselor(id)`:
 *   { id, fullName, title, avatar, specialty }
 */
export function RequestConnectionModal({ open, onClose, counselor }) {
  const user = getCurrentUser()
  const isClient = user?.role === 'client'

  // Không render gì nếu thiếu counselor — caller phải đảm bảo counselor có sẵn
  // trước khi mở modal.
  if (!counselor) return null

  // Counselor đã được gán cho client rồi? Để counselor list page tự chặn
  // mở modal, đây chỉ là defensive guard.
  if (!isClient) {
    return (
      <Drawer open={open} onClose={onClose} title="Yêu cầu kết nối" width="max-w-md">
        <p className="text-sm text-[var(--color-muted)]">
          Tính năng này chỉ dành cho tài khoản bệnh nhân.
        </p>
      </Drawer>
    )
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Yêu cầu kết nối"
      description={`Gửi đến ${counselor.fullName}${counselor.title ? ` — ${counselor.title}` : ''}`}
      width="max-w-md"
    >
      {/*
        `key` reset state mỗi khi mở modal: khi `open` chuyển từ false→true,
        React mount lại component → message/proposedAt/errorMsg về rỗng. Tránh
        vi phạm react-hooks/set-state-in-effect (đã từng làm trong effect).
      */}
      <RequestConnectionForm
        key={`${counselor.id}-${open ? 'on' : 'off'}`}
        counselor={counselor}
        onClose={onClose}
      />
    </Drawer>
  )
}

/**
 * Form thực sự — được wrap trong `<RequestConnectionModal>` với `key` để
 * reset state khi mở lại. Tách ra để tránh vi phạm "set state in effect".
 */
function RequestConnectionForm({ counselor, onClose }) {
  const [message, setMessage] = useState('')
  const [proposedAt, setProposedAt] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [success, setSuccess] = useState(false)

  // Đếm pending hiện tại để hiển thị cảnh báo trước khi gửi (UX).
  const { data: myReqData } = useMyConnectionRequests()
  const pendingCount = useMemo(
    () => filterPending(myReqData?.requests).length,
    [myReqData],
  )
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

  const handleClose = () => {
    if (createMutation.isPending) return
    onClose?.()
  }

  if (success) {
    return <SuccessPanel counselorName={counselor.fullName} onClose={handleClose} />
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Counselor summary */}
      <div className="flex items-center gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3">
        {counselor.avatar ? (
          <img
            src={toCdnUrl(counselor.avatar, { w: 80, h: 80, crop: 'fill', gravity: 'face' })}
            alt={counselor.fullName}
            className="h-12 w-12 rounded-full object-cover"
          />
        ) : (
          <div
            className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold text-white"
            style={{ backgroundColor: avatarColor(counselor.fullName) }}
            aria-label={counselor.fullName}
          >
            {avatarInitials(counselor.fullName)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">
            {counselor.fullName}
          </div>
          {counselor.specialty?.length > 0 && (
            <div className="mt-0.5 flex flex-wrap gap-1">
              {counselor.specialty.slice(0, 3).map((s) => (
                <Badge key={s} variant="brand" className="text-[10px]">
                  {s}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pending quota info */}
      <div
        className={
          remaining <= 0
            ? 'rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700'
            : 'rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800'
        }
      >
        {remaining <= 0 ? (
          <>
            Bạn đã gửi tối đa {MAX_PENDING} yêu cầu đang chờ. Vui lòng vào
            mục "Yêu cầu của tôi" để huỷ bớt trước khi gửi yêu cầu mới.
          </>
        ) : (
          <>
            Bạn có thể gửi thêm <strong>{remaining}</strong> yêu cầu nữa
            (tối đa {MAX_PENDING} yêu cầu đang chờ cùng lúc). Yêu cầu nào
            được chấp nhận trước sẽ là tham vấn viên chính của bạn; các yêu
            cầu còn lại tự động được huỷ.
          </>
        )}
      </div>

      {/* Lời nhắn (optional) */}
      <div className="space-y-1.5">
        <Label htmlFor="conn-message" className="flex items-center gap-1.5">
          <MessageSquare className="h-3.5 w-3.5" /> Lời nhắn cho tham vấn
          viên (tuỳ chọn)
        </Label>
        <Textarea
          id="conn-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={1000}
          placeholder="Chia sẻ ngắn gọn về vấn đề bạn đang gặp, mong muốn, hoặc khung giờ thuận tiện..."
          rows={4}
        />
        <p className="text-[11px] text-[var(--color-muted)]">
          {message.length}/1000 ký tự
        </p>
      </div>

      {/* Thời gian mong muốn (optional) */}
      <div className="space-y-1.5">
        <Label htmlFor="conn-proposed" className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5" /> Khung giờ mong muốn (tuỳ
          chọn)
        </Label>
        <Input
          id="conn-proposed"
          type="datetime-local"
          value={proposedAt}
          onChange={(e) => setProposedAt(e.target.value)}
        />
        <p className="text-[11px] text-[var(--color-muted)]">
          Tham vấn viên sẽ xem xét và đề xuất lịch cụ thể khi chấp nhận.
        </p>
      </div>

      {/* Error message */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
        >
          {errorMsg}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleClose}
          disabled={createMutation.isPending}
        >
          Huỷ bỏ
        </Button>
        <Button
          type="submit"
          variant="brand"
          disabled={createMutation.isPending || remaining <= 0}
        >
          {createMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Đang gửi...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" /> Gửi yêu cầu
            </>
          )}
        </Button>
      </div>
    </form>
  )
}

/**
 * Panel hiển thị sau khi tạo thành công — cho user biết điều gì sẽ xảy ra.
 */
function SuccessPanel({ counselorName, onClose }) {
  return (
    <div className="space-y-5 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <CheckCircle2 className="h-9 w-9" />
      </div>
      <div className="space-y-2">
        <h3 className="text-lg font-bold">Đã gửi yêu cầu!</h3>
        <p className="text-sm text-[var(--color-muted)]">
          Yêu cầu kết nối đã được gửi đến <strong>{counselorName}</strong>.
          Tham vấn viên sẽ phản hồi trong thời gian sớm nhất. Bạn có thể theo
          dõi trạng thái tại mục <em>Yêu cầu của tôi</em>.
        </p>
      </div>
      <Button variant="brand" onClick={onClose} className="w-full">
        Đóng
      </Button>
    </div>
  )
}
