/**
 * @file therapistAssignmentDomain — nhãn, màu và đường dẫn cho bài tập phía
 * tham vấn viên.
 *
 * Gom vào một file thuần JS để trang danh sách, trang chấm bài và test dùng
 * chung một nguồn sự thật: đổi nhãn trạng thái ở đây là mọi màn hình đổi theo,
 * không có chuyện list ghi "Chờ làm" còn trang chi tiết ghi "Chưa làm".
 */

/** Nhãn + variant Badge cho từng trạng thái vòng đời bài tập. */
export const ASSIGNMENT_STATUS = {
  assigned: { label: 'Chờ làm', variant: 'outline', tone: 'waiting' },
  in_progress: { label: 'Đang làm', variant: 'brand', tone: 'waiting' },
  submitted: { label: 'Cần chấm', variant: 'warning', tone: 'grading' },
  graded: { label: 'Đã chấm', variant: 'success', tone: 'graded' },
  /**
   * Tham vấn viên đã yêu cầu nộp lại. Vẫn là việc **của thân chủ**, nên xếp
   * vào nhóm "chờ làm" chứ không phải "cần chấm" — tham vấn viên không còn gì
   * để làm cho tới khi bài mới được nộp.
   */
  revision_requested: { label: 'Chờ nộp lại', variant: 'warning', tone: 'waiting' },
}

/** Trạng thái nào được coi là "đã hoàn thành" (thân chủ đã nộp). */
const DONE_STATUSES = new Set(['submitted', 'graded'])

/**
 * Trạng thái **miễn kiểm tra hạn nộp**.
 *
 * `revision_requested`: tham vấn viên chủ động trả bài sau hạn, nên hạn cũ
 * không còn ý nghĩa — đánh dấu "Quá hạn" ở đây là báo sai, vì BE đã cho thân
 * chủ nộp bù mà không chặn.
 */
const DEADLINE_EXEMPT_STATUSES = new Set(['revision_requested', ...DONE_STATUSES])

/**
 * Nhãn hiển thị, kèm điểm khi đã chấm.
 *
 * @param {{status?: string, gradeScore?: number|null}} exercise
 * @returns {string}
 */
export function statusLabelOf(exercise) {
  const status = ASSIGNMENT_STATUS[exercise?.status] ?? ASSIGNMENT_STATUS.assigned
  if (exercise?.status === 'graded' && exercise.gradeScore != null) {
    return `${status.label} · ${exercise.gradeScore}/100`
  }
  return status.label
}

/** Variant Badge của trạng thái — dùng thẳng cho `<Badge variant={...}>`. */
export function statusVariantOf(exercise) {
  return (ASSIGNMENT_STATUS[exercise?.status] ?? ASSIGNMENT_STATUS.assigned).variant
}

/**
 * Số bài theo từng **nhóm** trạng thái trên toàn bộ danh sách.
 *
 * BE trả `counts` theo 5 trạng thái gốc; bộ lọc trên UI gộp `assigned` +
 * `in_progress` + `revision_requested` thành "Chờ làm" và tách "Cần chấm"
 * (`submitted`) ra riêng — đây chính là việc mà tham vấn viên cần làm hằng ngày.
 *
 * `revision_requested` xếp vào "Chờ làm" vì bóng đã ở phần thân chủ: bài đang
 * chờ họ nộp lại, tham vấn viên không phải chấm.
 *
 * @param {Record<string, number>} [counts]
 * @returns {{all: number, waiting: number, grading: number, graded: number}}
 */
export function assignmentTotals(counts) {
  const assigned = counts?.assigned ?? 0
  const inProgress = counts?.in_progress ?? 0
  const submitted = counts?.submitted ?? 0
  const graded = counts?.graded ?? 0
  const revision = counts?.revision_requested ?? 0
  return {
    all: assigned + inProgress + submitted + graded + revision,
    waiting: assigned + inProgress + revision,
    grading: submitted,
    graded,
  }
}

/** Bài đã quá hạn nộp mà thân chủ chưa nộp. */
export function isOverdue(exercise, now = Date.now()) {
  if (!exercise?.dueDate) return false
  if (DEADLINE_EXEMPT_STATUSES.has(exercise.status)) return false
  const due = new Date(`${String(exercise.dueDate).slice(0, 10)}T23:59:59.999+07:00`)
  return !Number.isNaN(due.getTime()) && due.getTime() < now
}

/**
 * Đường dẫn trang chấm/xem chi tiết một bài tập của tham vấn viên.
 *
 * @param {{id: string}} exercise
 * @param {string} [from] — vị trí hiện tại (kèm query) để trang chi tiết quay lại đúng chỗ.
 * @returns {string}
 */
export function assignmentDetailHref(exercise, from) {
  const base = `/therapist/assignments/${encodeURIComponent(exercise.id)}`
  return from ? `${base}?from=${encodeURIComponent(from)}` : base
}

/**
 * Đường quay lại từ trang chi tiết.
 *
 * `from` do trang danh sách gắn vào link — chỉ nhận đường dẫn nội bộ của
 * chính trang bài tập để tránh open-redirect từ URL người dùng sửa tay.
 *
 * @param {string|null} [from]
 * @returns {string}
 */
export function assignmentBackHref(from) {
  if (from && from.startsWith('/therapist/assignments')) return from
  return '/therapist/assignments'
}
