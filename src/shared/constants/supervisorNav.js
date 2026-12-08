import {
  AlertTriangle,
  BarChart3,
  Brain,
  ClipboardList,
  LayoutDashboard,
  Calendar,
  MessageCircle,
  Users,
} from 'lucide-react'

/**
 * Nav sidebar của giám sát viên — mỗi mục là một câu hỏi nghiệp vụ riêng.
 *
 * - `/queue` là hàng đợi yêu cầu kết nối (tab Chờ duyệt + Tất cả, kèm hồ sơ
 *   intake). Trước đây tách `/review` và `/inbox` — cùng bảng, cùng dữ liệu,
 *   khác bộ nút; nay gộp một trang và 2 route cũ redirect về đây.
 * - `/threads` là triage bảng `alerts` (cảnh báo khủng hoảng) — KHÔNG phải
 *   danh sách cuộc trò chuyện, nên nhãn phải là "Cảnh báo". Alert của luồng
 *   yêu cầu kết nối đã bị lọc khỏi đây (`scope=clinical`) để không trùng với
 *   `/queue`.
 * - `/chat` là kênh giám sát client ↔ supervisor thật; trước đây chỉ vào được
 *   qua nút "Trao đổi" ở trang duyệt nên gần như không tìm thấy.
 */
export const SUPERVISOR_CORE_NAV = [
  { to: '/supervisor/dashboard', label: 'Bảng điều khiển', icon: LayoutDashboard },
  { to: '/supervisor/ai-management', label: 'Quản lý AI', icon: Brain },
  { to: '/supervisor/queue', label: 'Hàng đợi yêu cầu', icon: ClipboardList },
  { to: '/supervisor/threads', label: 'Cảnh báo', icon: AlertTriangle },
  { to: '/supervisor/chat', label: 'Hội thoại giám sát', icon: MessageCircle },
  { to: '/supervisor/sessions', label: 'Phiên điều trị', icon: Calendar },
  { to: '/supervisor/clients', label: 'Phân công tham vấn viên', icon: Users },
  { to: '/supervisor/reports', label: 'Báo cáo', icon: BarChart3 },
]
