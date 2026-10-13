import { getCurrentUser } from '@/data/mockAuth'
import { QuestionBankPage } from '@/features/questionBank/ui/QuestionBankPage'

/**
 * @file AdminQuestionBankPage — CMS ngân hàng câu hỏi dùng chung.
 *
 * Admin là chủ sở hữu kho chung: đây là nơi DUY NHẤT thêm / sửa / xoá / xuất
 * bản câu hỏi mà mọi tham vấn viên đều dùng được. Tham vấn viên chỉ đọc và
 * sao chép về kho riêng (`/therapist/quiz-bank`).
 *
 * Lưu ý: Component này chỉ wrap QuestionBankPage với userRole="admin".
 * Phần UI redesign thật sự nằm trong `features/questionBank/ui/QuestionBankPage`.
 */
export function AdminQuestionBankPage() {
  // Gán vào biến trước rồi mới truyền vào JSX: không dùng được optional
  // chaining (`?.`) trong phần thuộc tính của JSX.
  const adminId = getCurrentUser()?.id
  // `role` là prop của React truyền xuống DOM element, ESLint hiểu nhầm thành
  // ARIA role (`admin` không phải role ARIA hợp lệ) nên đặt tên là `userRole`.
  return <QuestionBankPage userRole="admin" counselorId={adminId} />
}