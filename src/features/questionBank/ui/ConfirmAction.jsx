import { Button } from '@/components/ui'

/**
 * @file ConfirmAction — nút hành động 2 bước, xác nhận ngay tại chỗ.
 *
 * VÌ SAO KHÔNG DÙNG `window.confirm`: hộp thoại trình duyệt chặn toàn bộ
 * luồng, không style được theo design system, không dịch được và quan trọng
 * nhất là **chặn kiểm thử tự động** (Playwright phải xử lý modal riêng thay vì
 * điều khiển trang). Hộp xác nhận nằm ngay trên card giữ nguyên ngữ cảnh: bác
 * sĩ nhìn thấy câu hỏi mình đang xác nhận.
 *
 * VÌ SAO `open` LÀ PROP chứ không tự quản lý: hành động này do nút bên cạnh
 * trong danh sách kích hoạt (nút "Xuất bản" nằm ở hàng nút của card, còn hộp
 * xác nhận nằm ở dòng dưới). Hai vị trí tách rời nên `ConfirmAction` không thể
 * tự mở — phải nhận cờ `open` từ component cha.
 *
 * @param {object} props
 * @param {boolean} props.open - hộp xác nhận có đang mở không
 * @param {function} props.onCancel - đóng hộp xác nhận
 * @param {string} props.confirmLabel - nút đồng ý
 * @param {string} props.prompt - câu hỏi xác nhận
 * @param {string} [props.hint] - giải thích bổ sung (vd: hậu quả)
 * @param {function} props.onConfirm
 */
export function ConfirmAction({ open, onCancel, confirmLabel, prompt, hint, onConfirm }) {
  if (!open) return null

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1.5">
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold leading-tight text-amber-900">{prompt}</p>
        {hint && <p className="text-[11px] leading-tight text-amber-700">{hint}</p>}
      </div>
      <Button variant="brand" size="sm" onClick={onConfirm}>
        {confirmLabel}
      </Button>
      <Button variant="ghost" size="sm" onClick={onCancel}>
        Huỷ
      </Button>
    </div>
  )
}
