import { ConfirmDialog } from '@/components/ui'

/**
 * @file ConfirmAction — wrapper mỏng của `ConfirmDialog` (handouts).
 *
 * Giữ nguyên tên export + hợp đồng prop cũ (`open`, `onCancel`, `onConfirm`,
 * `confirmLabel`, `pendingLabel`, `prompt`, `hint`, `title`, `destructive`,
 * `pending`) để không caller nào phải sửa. Logic nằm ở
 * `components/ui/confirm-dialog`.
 *
 * @param {object} props — xem `ConfirmDialog`.
 */
export function ConfirmAction(props) {
  return <ConfirmDialog {...props} />
}
