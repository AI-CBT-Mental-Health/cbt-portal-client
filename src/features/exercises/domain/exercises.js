/**
 * @file Exercises domain — trạng thái và hạn nộp của bài tập CBT.
 *
 * Status enum khớp BE: `assigned | in_progress | submitted | graded | revision_requested`.
 */

/** Bài còn phải làm: chưa nộp, hoặc tham vấn viên vừa yêu cầu nộp lại. */
export const isActive = (ex) =>
  ex.status === 'assigned' || ex.status === 'in_progress' || ex.status === 'revision_requested'
export const isDone = (ex) => ex.status === 'submitted' || ex.status === 'graded'

/** Đã nộp hoặc đã chấm trên tổng số bài được giao. */
export function progressOf(exercises) {
  return { done: exercises.filter(isDone).length, total: exercises.length }
}

/**
 * Số ngày lịch từ hôm nay tới hạn (âm = quá hạn, 0 = hôm nay).
 * `dueDate` là `YYYY-MM-DD` hoặc ISO datetime; chỉ lấy phần ngày để giờ và múi
 * giờ không làm lệch kết quả. `Math.round` chống lệch 1 giờ khi đổi giờ mùa hè.
 */
export function daysUntilDue(dueDate, now = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dueDate ?? ''))
  if (!match) return null
  const due = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((due.getTime() - today.getTime()) / 86_400_000)
}

/** @returns {'none' | 'overdue' | 'soon' | 'later'} */
export function dueTone(days) {
  if (days === null) return 'none'
  if (days < 0) return 'overdue'
  if (days <= 2) return 'soon'
  return 'later'
}
