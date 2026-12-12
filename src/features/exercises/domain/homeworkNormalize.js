/**
 * @file homeworkNormalize — chuẩn hoá bài tập + quiz đã giao về 1 shape.
 *
 * VÌ SAO CẦN:
 * "Bài được giao" hiện nằm ở 2 backend tách đôi:
 *   - `GET /exercises`            → status `assigned | in_progress | submitted | graded`
 *   - `GET /quizzes/assignments`  → status `assigned | in_progress | completed`
 *
 * Người dùng không quan tâm bài đó đến từ module nào — họ chỉ thấy "bài được
 * giao". Nhưng 2 enum status khác nhau nên UI phải rẽ nhánh ở mọi chỗ, và
 * dễ sinh bug: `ClientSessionsPage` gom homework từ quiz assignments nhưng link
 * tới `/client/exercises` → bệnh nhân bấm vào trang không có bài đó.
 *
 * Chuẩn hoá ở FE về 1 trạng thái dùng chung, để `isActive`/`isDone` của
 * `features/exercises/domain/exercises.js` dùng lại nguyên vẹn:
 *
 *   - `assigned`        → `assigned`   (chưa làm)
 *   - `in_progress`     → `in_progress`(đang làm)
 *   - `submitted`       → `submitted`  (đã nộp, chờ chấm)
 *   - `graded`          → `graded`     (đã chấm)
 *   - `completed` (quiz)→ `graded`     (đã chấm — quiz tự chấm khi nộp)
 *
 * Module thuần (pure): không React, không network → test được không cần DOM.
 */

/**
 * Trạng thái chuẩn hoá của 1 bài được giao.
 *
 * @typedef {'assigned'|'in_progress'|'submitted'|'graded'|'revision_requested'} HomeworkStatus
 */

/**
 * @typedef {object} HomeworkItem
 * @property {string} id
 * @property {'exercise'|'quiz'} source - nguồn gốc để UI gắn badge phân biệt
 * @property {string} title
 * @property {string|null} clientId
 * @property {string|null} dueDate
 * @property {number|null} sessionNumber
 * @property {HomeworkStatus} status
 * @property {number|null} score
 * @property {number|null} gradeScore
 * @property {string|null} gradeFeedback
 * @property {string|null} submittedAt
 * @property {string|null} completedAt
 */

/**
 * Chuẩn hoá status của quiz assignment về status dùng chung.
 *
 * Quiz tự chấm điểm ngay khi nộp nên không có trạng thái "đã nộp chờ chấm" —
 * `completed` tương đương `graded`.
 *
 * @param {string} status
 * @returns {HomeworkStatus}
 */
export function normalizeQuizStatus(status) {
  switch (status) {
    case 'in_progress':
      return 'in_progress'
    case 'submitted':
      return 'submitted'
    case 'completed':
      return 'graded'
    case 'graded':
      return 'graded'
    default:
      return 'assigned'
  }
}

/**
 * Chuẩn hoá status của exercise về status dùng chung.
 *
 * @param {string} status
 * @returns {HomeworkStatus}
 */
export function normalizeExerciseStatus(status) {
  switch (status) {
    case 'in_progress':
      return 'in_progress'
    case 'submitted':
      return 'submitted'
    case 'graded':
      return 'graded'
    case 'revision_requested':
      return 'revision_requested'
    default:
      return 'assigned'
  }
}

/**
 * @param {object} ex - row từ `GET /exercises`
 * @returns {HomeworkItem}
 */
export function fromExercise(ex) {
  return {
    id: ex.id,
    source: 'exercise',
    title: ex.title || 'Bài tập',
    clientId: ex.clientId ?? null,
    dueDate: ex.dueDate ?? null,
    sessionNumber: ex.sessionNumber ?? null,
    status: normalizeExerciseStatus(ex.status),
    score: null,
    gradeScore: ex.gradeScore ?? null,
    gradeFeedback: ex.gradeFeedback ?? null,
    submittedAt: ex.submittedAt ?? null,
    completedAt: null,
  }
}

/**
 * @param {object} a - row từ `GET /quizzes/assignments`
 * @returns {HomeworkItem}
 */
export function fromQuizAssignment(a) {
  return {
    id: a.id,
    source: 'quiz',
    // BE đã JOIN sẵn tên quiz từ bảng `quizzes` → `quizTitle`.
    title: a.quizTitle || a.title || 'Bài kiểm tra',
    clientId: a.clientId ?? null,
    dueDate: a.dueDate ?? null,
    sessionNumber: a.sessionId ?? null,
    status: normalizeQuizStatus(a.status),
    // Quiz chấm theo % (0–100), exercise chấm theo điểm.
    score: a.score ?? null,
    gradeScore: null,
    gradeFeedback: null,
    submittedAt: a.completedAt ?? null,
    completedAt: a.completedAt ?? null,
  }
}

/**
 * Gộp 2 nguồn thành 1 danh sách, sắp xếp theo mức độ ưu tiên.
 *
 * Thứ tự: bài cần nộp lại → đang làm → mới giao → đã nộp chờ chấm → đã chấm.
 * Trong mỗi nhóm, bài sắp hạn nhất lên trước; bài không hạn xuống cuối.
 *
 * @param {object[]} exercises
 * @param {object[]} assignments
 * @returns {HomeworkItem[]}
 */
export function mergeHomework(exercises, assignments) {
  const merged = [
    ...(exercises || []).map(fromExercise),
    ...(assignments || []).map(fromQuizAssignment),
  ]

  const order = {
    revision_requested: 0,
    in_progress: 1,
    assigned: 2,
    submitted: 3,
    graded: 4,
  }
  return merged.sort((a, b) => {
    const diff = (order[a.status] ?? 9) - (order[b.status] ?? 9)
    if (diff !== 0) return diff
    const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Infinity
    const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Infinity
    if (aDue !== bDue) return aDue - bDue
    return a.title.localeCompare(b.title)
  })
}
