import { ConfirmDialog } from '@/components/ui'

/**
 * @file ConfirmAction — wrapper mỏng của `ConfirmDialog` (question bank).
 *
 * Trước đây là hộp xác nhận inline (hàng nhật) để giữ ngữ cảnh câu hỏi.
 * Nay dùng chung `ConfirmDialog` (Radix Dialog, portal, focus trap) để mọi
 * hành động phá huỷ trong app đều có một loại hộp thoại duy nhất.
 *
 * Giữ nguyên tên export + hợp đồng prop cũ (`open`, `onCancel`, `onConfirm`,
 * `confirmLabel`, `prompt`, `hint`) để không caller nào phải sửa.
 *
 * @param {object} props — xem `ConfirmDialog`.
 */
export function ConfirmAction(props) {
  return <ConfirmDialog {...props} />
}
