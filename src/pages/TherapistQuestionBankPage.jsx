import { getCurrentUser } from '@/data/mockAuth'
import { QuestionBankPage } from '@/features/questionBank/ui/QuestionBankPage'

/**
 * @file TherapistQuestionBankPage — kho câu hỏi riêng của tham vấn viên.
 *
 * Tham vấn viên soạn câu hỏi cho caseload của mình (ví dụ câu hỏi về ca lâm sàng
 * cụ thể) rồi kéo vào bài tập. Họ cũng xem được kho chung của admin và sao chép
 * về kho riêng khi muốn tu biến.
 */
export function TherapistQuestionBankPage() {
  // Gán vào biến trước rồi mới truyền vào JSX: không dùng được optional
  // chaining (`?.`) trong phần thuộc tính của JSX.
  const counselorId = getCurrentUser()?.id
  // `role` là prop của React truyền xuống DOM element, ESLint hiểu nhầm thành
  // ARIA role (`therapist` không phải role ARIA hợp lệ) nên đặt tên là
  // `userRole`.
  return <QuestionBankPage userRole="therapist" counselorId={counselorId} />
}
