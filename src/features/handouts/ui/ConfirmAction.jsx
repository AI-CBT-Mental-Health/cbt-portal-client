import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui'

/**
 * @file ConfirmAction — hộp thoại xác nhận hành động phá huỷ (modal).
 *
 * Bản sao thu gọn của `features/questionBank/ui/ConfirmAction` cho handouts.
 * Hỗ trợ prop `destructive` để đổi màu nút sang rose (xoá là hành động phá
 * huỷ, cần phân biệt thị giác với "Lưu" / "Cập nhật").
 *
 * Modal render qua `Dialog` (Radix) nên luôn nằm trên cùng (portal) — người
 * dùng luôn nhìn thấy nút xác nhận, không bị cuộn ra khỏi khung nhìn.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onCancel
 * @param {string} props.confirmLabel
 * @param {string} props.prompt
 * @param {string} [props.hint]
 * @param {function} props.onConfirm
 * @param {boolean} [props.destructive] - đổi nút confirm sang rose-700
 * @param {string} [props.title] - tiêu đề modal (mặc định: prompt)
 * @param {boolean} [props.pending] - đang gọi API, disable nút xác nhận
 * @param {string} [props.pendingLabel] - nhãn khi đang pending
 */
export function ConfirmAction({
  open,
  onCancel,
  confirmLabel,
  prompt,
  hint,
  onConfirm,
  destructive,
  title,
  pending = false,
  pendingLabel = 'Đang xử lý…',
}) {
  return (
    <Dialog
      open={!!open}
      onOpenChange={(next) => {
        if (!next && !pending) onCancel?.()
      }}
    >
      <DialogContent className="max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{title || prompt}</DialogTitle>
          {hint && <DialogDescription>{hint}</DialogDescription>}
        </DialogHeader>
        {title && prompt && (
          <p className="text-sm leading-relaxed text-[var(--color-muted)]">{prompt}</p>
        )}
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={pending}>
            Huỷ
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
