import { TherapistAssignmentLibrary } from '@/features/treatment/ui/TherapistAssignmentLibrary'

/**
 * `/therapist/assignments` — "Tài nguyên thực hành".
 *
 * Danh sách **toàn bộ bài đã giao** cho thân chủ, mỗi bài một hàng; bấm vào
 * hàng mở `/therapist/assignments/:exerciseId` để xem bài làm và chấm điểm.
 *
 * Trước đây route này render `SubmissionInbox` (hộp thư chấm bài dạng
 * master–detail) — chỉ hiện bài **đã nộp**, không cho thấy bài còn treo, và
 * nhồi cả form chấm vào cột phải của danh sách.
 */
export function TherapistAssignmentsPage() {
  return <TherapistAssignmentLibrary />
}
