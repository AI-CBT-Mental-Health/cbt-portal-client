/**
 * @file submissionMapper — chuyển bài tập từ API (`GET /exercises`) sang shape
 * mà `SubmissionInbox` hiển thị.
 *
 * Vì sao cần lớp này: API trả `ExerciseDto` (status assigned/submitted/graded,
 * `answer`, `gradeScore`…) còn UI chấm bài làm việc với `pending`/`graded`,
 * `client`, `formData`. Gom chuyển đổi vào 1 hàm thuần để test được và UI
 * không phải biết hình dạng DTO.
 */

const FALLBACK_CLIENT_NAME = 'Bệnh nhân'

/** Chỉ bài đã nộp hoặc đã chấm mới xuất hiện trong hộp thư chấm bài. */
const GRADABLE_STATUSES = new Set(['submitted', 'graded'])

/**
 * @param {object} exercise — `ExerciseDto` từ `GET /exercises`
 * @returns {object} submission cho `SubmissionInbox`
 */
export function toSubmission(exercise) {
  const { handoutId = null, ...formData } = exercise.answer ?? {}
  const hasAnswer = exercise.answer != null
  const graded = exercise.status === 'graded'

  return {
    id: exercise.id,
    client: exercise.clientName || FALLBACK_CLIENT_NAME,
    clientId: exercise.clientId,
    sessionId: exercise.sessionId,
    sessionNumber: exercise.sessionNumber,
    handoutId,
    title: exercise.title,
    submittedAt: exercise.submittedAt,
    status: graded ? 'graded' : 'pending',
    formData: hasAnswer ? formData : null,
    ...(graded ? { score: exercise.gradeScore, feedback: exercise.gradeFeedback ?? '' } : {}),
  }
}

/**
 * @param {object[]|null|undefined} exercises
 * @returns {object[]}
 */
export function toSubmissions(exercises) {
  if (!Array.isArray(exercises)) return []
  return exercises.filter((e) => GRADABLE_STATUSES.has(e.status)).map(toSubmission)
}
