import { useRef } from 'react'

import { Button } from './button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog'

/**
 * @file ConfirmDialog — hộp thoại xác nhận dùng chung cho mọi hành động phá huỷ.
 *
 * VÌ SAO KHÔNG DÙNG `window.confirm`:
 *  - Hộp thoại trình duyệt chặn toàn bộ luồng, không style được theo design
 *    system, không dịch được và quan trọng nhất là **chặn kiểm thử tự động**.
 *  - `ConfirmDialog` dựng trên primitive `Dialog` (Radix) nên:
 *      + render qua portal → luôn nằm trên cùng, không bị cuộn ra khỏi khung nhìn;
 *      + focus trap + Escape + click-outside + scroll lock đi kèm primitive;
 *      + nút xác nhận KHÔNG tự động được focus (an toàn cho hành động phá huỷ).
 *
 * HỢP ĐỒNG PROP (giữ nguyên để các caller cũ không phải sửa):
 *  - `open` — hộp thoại có đang mở không (component cha giữ state).
 *  - `onCancel` — đóng hộp thoại (bấm Huỷ / Escape / click overlay).
 *  - `onConfirm` — xác nhận hành động phá huỷ.
 *  - `confirmLabel` / `pendingLabel` — nhãn nút xác nhận (mặc định tiếng Việt).
 *  - `prompt` — câu hỏi xác nhận (dùng làm tiêu đề khi không có `title`).
 *  - `hint` — giải thích hậu quả (hiển thị dưới dạng mô tả của hộp thoại).
 *  - `title` — tiêu đề riêng (mặc định: `prompt`).
 *  - `description` — mô tả ngắn (ưu tiên `hint` làm mô tả nếu không có).
 *  - `destructive` — nút xác nhận dùng màu đỏ (rose) thay vì brand.
 *  - `pending` — đang gọi API: khoá nút, khoá đóng hộp thoại.
 *  - `children` — nội dung phụ (vd: ô nhập lý do).
 */

const DEFAULT_CONFIRM_LABEL = 'Xác nhận'
const DEFAULT_PENDING_LABEL = 'Đang xử lý…'
const DEFAULT_CANCEL_LABEL = 'Huỷ'
const DEFAULT_TITLE = 'Xác nhận thao tác'
const DEFAULT_DESCRIPTION = 'Bạn đang thực hiện một hành động cần xác nhận.'

export function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  confirmLabel = DEFAULT_CONFIRM_LABEL,
  pendingLabel = DEFAULT_PENDING_LABEL,
  cancelLabel = DEFAULT_CANCEL_LABEL,
  prompt,
  hint,
  title,
  description,
  destructive = false,
  pending = false,
  children,
}) {
  const cancelRef = useRef(null)
  // Tiêu đề luôn phải có (yêu cầu a11y của Radix): ưu tiên `title`, sau đó
  // `prompt`, cuối cùng là nhãn mặc định.
  const heading = title || prompt || DEFAULT_TITLE
  // Mô tả luôn được render để `aria-describedby` không bị trỏ tới id rỗng.
  const descText = description || hint || DEFAULT_DESCRIPTION
  // `hint` chỉ hiện thêm ở thân hộp thoại khi `description` đã chiếm vai trò
  // mô tả — tránh lặp lại cùng một câu.
  const showHintInBody = Boolean(hint && description)
  const showPromptInBody = Boolean(prompt && title)

  return (
    <Dialog
      open={!!open}
      onOpenChange={(next) => {
        // Đang gọi API → không cho đóng hộp thoại (chặn xoá nhầm 2 lần).
        if (!next && !pending) onCancel?.()
      }}
    >
      <DialogContent
        className="max-w-md"
        // Không tự động focus nút xác nhận — nút phá huỷ mặc định an toàn hơn.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          cancelRef.current?.focus()
        }}
        onEscapeKeyDown={(event) => {
          if (pending) event.preventDefault()
        }}
        onPointerDownOutside={(event) => {
          if (pending) event.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle>{heading}</DialogTitle>
          <DialogDescription>{descText}</DialogDescription>
        </DialogHeader>
        {showPromptInBody && (
          <p className="text-sm leading-relaxed text-[var(--color-muted)]">{prompt}</p>
        )}
        {showHintInBody && (
          <p className="text-sm leading-relaxed text-[var(--color-muted)]">{hint}</p>
        )}
        {children}
        <DialogFooter>
          <Button
            ref={cancelRef}
            variant="ghost"
            size="sm"
            onClick={onCancel}
            disabled={pending}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'brand'}
            size="sm"
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? pendingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
