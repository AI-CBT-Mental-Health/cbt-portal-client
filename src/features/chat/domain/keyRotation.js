/**
 * @file keyRotation — hằng số cho flow xoay khoá E2E trong khung chat.
 *
 * Tách khỏi component để tuân thủ `react-refresh/only-export-components`.
 *
 * @see features/chat/ui/ChatKeyRotationDialog.jsx
 */

/** Từ user phải gõ đúng để xác nhận. */
export const ROTATION_CONFIRM_WORD = 'XOA KHOA'

/**
 * Danh sách thứ sẽ mất khi xoay khoá.
 */
export const ROTATION_WARNINGS = [
  'Lịch sử trước thời điểm này sẽ không thể đọc lại',
  'Tin nhắn đã mã hoá bằng khóa cũ sẽ hiện là không giải mã được',
  'Bạn cần mã dự phòng 12 từ để khôi phục khóa mới nếu mất thiết bị',
]
