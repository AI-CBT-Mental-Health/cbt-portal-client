/**
 * @file Mock Quiz Assignments — lưu bài tập therapist giao cho bệnh nhân.
 *
 * VÌ SAO CẦN FILE NÀY:
 * Trước đây `QuizAssignmentDialog` gán `clientId: 'client-default'` (id không
 * tồn tại) và 2 trang cha chỉ `console.log` kết quả — bài tập tạo xong rơi mất,
 * bệnh nhân không bao giờ thấy gì. Nay có chỗ lưu thật.
 *
 * Mô hình: `quiz-assignments.json` vẫn là seed (read-only, Vite phục vụ tĩnh).
 * Module này giữ phần CHÊNH LỆCH: quiz do therapist soạn + assignment đã giao +
 * kết quả bệnh nhân nộp. Lúc đọc, `mergeWithSeed` gộp lại.
 *
 * Pattern giống `src/data/mockMyCourses.js`: đọc → biến đổi → ghi, luôn trả
 * object MỚI.
 */

const STORAGE_KEY = 'cbt-quiz-assignments'

/**
 * @typedef {object} StoredQuiz
 * @property {string} id
 * @property {string} title
 * @property {string} [courseId]
 * @property {number} [sessionNumber]
 * @property {object[]} questions
 * @property {string} createdAt
 *
 * @typedef {object} StoredAssignment
 * @property {string} id
 * @property {string} quizId
 * @property {string} title
 * @property {string} clientId
 * @property {string} clientName
 * @property {string} therapistId
 * @property {string} dueDate
 * @property {'assigned'|'in_progress'|'completed'} status
 * @property {number|null} score
 * @property {string} [completedAt]
 */

/** @returns {{ quizzes: StoredQuiz[], assignments: StoredAssignment[] }} */
function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { quizzes: [], assignments: [] }
    const parsed = JSON.parse(raw)
    return {
      quizzes: Array.isArray(parsed?.quizzes) ? parsed.quizzes : [],
      assignments: Array.isArray(parsed?.assignments) ? parsed.assignments : [],
    }
  } catch {
    return { quizzes: [], assignments: [] }
  }
}

/** @param {{ quizzes: StoredQuiz[], assignments: StoredAssignment[] }} data */
function writeAll(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

/**
 * Gộp seed (từ `quiz-assignments.json`) với phần lưu cục bộ.
 *
 * Assignment cục bộ ghi đè assignment cùng id của seed nên thay đổi trạng
 * thái/điểm luôn thắng bản gốc.
 *
 * @param {{ assignments?: object[], quizzes?: object[] }} [seed]
 * @returns {{ assignments: object[], quizzes: object[] }}
 */
export function mergeWithSeed(seed) {
  const { quizzes, assignments } = readAll()
  const seedQuizzes = seed?.quizzes || []
  const seedAssignments = seed?.assignments || []

  const quizById = new Map(seedQuizzes.map((q) => [q.id, q]))
  for (const q of quizzes) quizById.set(q.id, q)

  const assignmentById = new Map(seedAssignments.map((a) => [a.id, a]))
  for (const a of assignments) assignmentById.set(a.id, a)

  return {
    // Trước đây lấy từ `assignmentById` — sai: mỗi assignment lại sinh ra 1
    // quiz rỗng, làm danh sách "bài tập đã soạn" nhân bản theo số bệnh nhân.
    quizzes: [...quizById.values()].map(
      (q) => q,
    ),
    assignments: [...assignmentById.values()],
  }
}

/**
 * Lưu 1 quiz (draft hoặc đã giao) và trả về bản đã lưu.
 *
 * @param {object} quiz
 * @param {object} [meta] - { courseId, sessionNumber }
 * @returns {StoredQuiz}
 */
export function saveQuiz(quiz, meta = {}) {
  const { quizzes, assignments } = readAll()
  const saved = {
    ...quiz,
    id: quiz.id || `quiz-new-${Date.now()}`,
    ...meta,
    createdAt: quiz.createdAt || new Date().toISOString(),
  }
  writeAll({
    quizzes: [...quizzes.filter((q) => q.id !== saved.id), saved],
    assignments,
  })
  return saved
}

/**
 * Giao 1 quiz cho 1 hoặc nhiều bệnh nhân.
 *
 * Mỗi bệnh nhân nhận 1 assignment riêng vì `useMyAssignments()` lọc theo
 * `clientId`; giao chung 1 bản ghi sẽ khiến chỉ một người nhìn thấy.
 *
 * @param {object} quiz - quiz đã lưu
 * @param {object[]} clients - [{ id, fullName }]
 * @param {object} options - { dueDate, therapistId, courseId, sessionNumber }
 * @returns {StoredAssignment[]} các assignment vừa tạo
 */
export function assignQuiz(quiz, clients, options = {}) {
  const { quizzes, assignments } = readAll()
  const dueDate =
    options.dueDate || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
  const stamp = Date.now()

  const created = clients.map((client, i) => ({
    id: `qa-${stamp}-${i}-${client.id}`,
    quizId: quiz.id,
    title: quiz.title || 'Bài tập',
    clientId: client.id,
    clientName: client.fullName || '',
    therapistId: options.therapistId || '',
    dueDate,
    status: 'assigned',
    score: null,
    // 3 trường này trả lời "bài này giao cho ai, trong chương trình nào, buổi
    // nào" — đủ để hồ sơ bệnh nhân và lịch hiển thị lại mà không cần join bảng.
    courseId: options.courseId,
    courseTitle: options.courseTitle,
    sessionNumber: options.sessionNumber,
  }))

  const newIds = new Set(created.map((a) => a.id))
  writeAll({
    quizzes,
    assignments: [...assignments.filter((a) => !newIds.has(a.id)), ...created],
  })
  return created
}

/**
 * Cập nhật trạng thái / điểm của 1 assignment (bệnh nhân nộp bài xong).
 *
 * @param {string} id
 * @param {object} patch
 * @returns {StoredAssignment|null}
 */
export function updateAssignment(id, patch) {
  const { quizzes, assignments } = readAll()
  let updated = null
  const next = assignments.map((a) => {
    if (a.id !== id) return a
    updated = { ...a, ...patch, id }
    return updated
  })
  if (updated) writeAll({ quizzes, assignments: next })
  return updated
}

/** @returns {StoredQuiz[]} các quiz do therapist đã soạn */
export function getSavedQuizzes() {
  return readAll().quizzes
}

/** @returns {StoredAssignment[]} assignment đã giao qua UI therapist */
export function getSavedAssignments() {
  return readAll().assignments
}

/** Xoá toàn bộ dữ liệu cục bộ (dùng cho reset demo). */
export function clearQuizAssignments() {
  localStorage.removeItem(STORAGE_KEY)
}
