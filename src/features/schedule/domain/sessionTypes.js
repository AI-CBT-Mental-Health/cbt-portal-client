/**
 * @file sessionTypes — nhãn + icon cho từng loại buổi hẹn.
 *
 * Tách riêng khỏi `SessionDetailModal.jsx` vì `react-refresh/only-export-components`
 * yêu cầu 1 file chỉ export component: file này trước đây vừa export hằng số
 * vừa export component nên Fast Refresh không hoạt động (sửa 1 dòng JSX là cả
 * trang phải reload).
 */

import { MapPin, MessageCircle, Video } from 'lucide-react'

export const SESSION_TYPES = [
  { value: 'video', label: 'Video call', Icon: Video },
  { value: 'in_person', label: 'Tại phòng', Icon: MapPin },
  { value: 'chat', label: 'Chat ẩn danh', Icon: MessageCircle },
]
