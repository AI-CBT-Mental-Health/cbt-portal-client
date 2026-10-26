import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  MessageCircle,
  Users,
} from 'lucide-react'

/**
 * Nav sidebar của giám sát viên — mỗi mục là một câu hỏi nghiệp vụ riêng.
 *
 * - `/review` là hàng đợi duyệt yêu cầu kết nối (kèm hồ sơ intake).
 * - `/threads` là triage bảng `alerts` (cảnh báo khủng hoảng) — KHÔNG phải
 *   danh sách cuộc trò chuyện, nên nhãn phải là "Cảnh báo".
 * - `/chat` là kênh giám sát client ↔ supervisor thật; trước đây chỉ vào được
 *   qua nút "Trao đổi" ở trang duyệt nên gần như không tìm thấy.
 * - `/inbox` là hộp thư của tham vấn viên (cùng bảng `connection_requests` với
 *   `/review`) nên không đưa vào nav; route vẫn tồn tại ở chế độ chỉ đọc để
 *   tra cứu lịch sử.
 */
export const SUPERVISOR_CORE_NAV = [
  { to: '/supervisor/dashboard', label: 'Bảng điều khiển', icon: LayoutDashboard },
  { to: '/supervisor/review', label: 'Duyệt yêu cầu', icon: ClipboardList },
  { to: '/supervisor/threads', label: 'Cảnh báo', icon: AlertTriangle },
  { to: '/supervisor/chat', label: 'Hội thoại giám sát', icon: MessageCircle },
  { to: '/supervisor/clients', label: 'Phân công tham vấn viên', icon: Users },
  { to: '/supervisor/reports', label: 'Báo cáo', icon: BarChart3 },
]
