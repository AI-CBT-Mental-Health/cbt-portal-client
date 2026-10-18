import { Button } from '@/components/ui'

/**
 * @file ConfirmAction — nút hành động 2 bước, xác nhận ngay tại chỗ.
 *
 * Bản sao thu gọn của `features/questionBank/ui/ConfirmAction` cho handouts.
 * Hỗ trợ prop `destructive` để đổi màu nút sang rose (xoá là hành động phá
 * huỷ, cần phân biệt thị giác với "Lưu" / "Cập nhật").
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onCancel
 * @param {string} props.confirmLabel
 * @param {string} props.prompt
 * @param {string} [props.hint]
 * @param {function} props.onConfirm
 * @param {boolean} [props.destructive] - đổi nút confirm sang rose-700
 */
export function ConfirmAction({
  open,
  onCancel,
  confirmLabel,
  prompt,
  hint,
  onConfirm,
  destructive,
}) {
  if (!open) return null

  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 rounded-lg border px-2 py-1.5 ${
        destructive
          ? 'border-rose-300 bg-rose-50'
          : 'border-amber-300 bg-amber-50'
      }`}
    >
      <div className="min-w-0 flex-1">
        <p
          className={`text-[11px] font-semibold leading-tight ${
            destructive ? 'text-rose-900' : 'text-amber-900'
          }`}
        >
          {prompt}
        </p>
        {hint && (
          <p
            className={`text-[10px] leading-tight ${
              destructive ? 'text-rose-700' : 'text-amber-700'
            }`}
          >
            {hint}
          </p>
        )}
      </div>
      <Button
        variant={destructive ? 'destructive' : 'brand'}
        size="sm"
        onClick={onConfirm}
      >
        {confirmLabel}
      </Button>
      <Button variant="ghost" size="sm" onClick={onCancel}>
        Huỷ
      </Button>
    </div>
  )
}
