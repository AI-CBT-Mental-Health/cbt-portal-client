/**
 * @file sessionTypes — nhãn + icon cho từng loại buổi hẹn.
 *
 * Hiện chỉ hỗ trợ 1 loại duy nhất: `chat` (Chat ẩn danh). Trước đây còn
 * `video` và `in_person`, nhưng từ Phase 7b hệ thống đã đồng bất buộc sang
 * hình thức tư vấn ẩn danh qua chat — counselor và bệnh nhân trao đổi qua
 * thread 1-1, không còn video call / gặp mặt trực tiếp.
 *
 * Tách riêng khỏi `SessionDetailModal.jsx` vì `react-refresh/only-export-components`
 * yêu cầu 1 file chỉ export component: file này trước đây vừa export hằng số
 * vừa export component nên Fast Refresh không hoạt động (sửa 1 dòng JSX là cả
 * trang phải reload).
 */

import { MessageCircle } from 'lucide-react'

export const SESSION_TYPES = [
  { value: 'chat', label: 'Chat ẩn danh', Icon: MessageCircle },
]

/**
 * Normalize type cũ (`video` / `in_person`) về `chat` khi đọc từ data cũ
 * (mock seed, payload cũ, BE trả về giá trị lịch sử). UI và detector chỉ
 * làm việc với `chat` — gọi hàm này ở mọi nơi đọc `session.type` từ API.
 */
export function normalizeSessionType(type) {
  return type === 'chat' ? 'chat' : 'chat'
}
