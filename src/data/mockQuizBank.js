/**
 * @file mockQuizBank — kho câu hỏi do tham vấn viên tự soạn, lưu localStorage.
 *
 * VÌ SAO CẦN:
 * Mỗi lần giao bài, `QuizBuilder` tạo quiz mới từ đầu — cùng một câu hỏi
 * về "distortion là gì" bị soạn lại cho mỗi buổi. Kho câu hỏi tách phần
 * "soạn" khỏi phần "giao": soạn 1 lần, xếp vào ngân hàng, rồi kéo ra ghép
 * thành nhiều bài khác nhau cho nhiều bệnh nhân.
 *
 * Pattern giống `mockMyCourses.js`: đọc → biến đổi → ghi, luôn trả object MỚI.
 */

const STORAGE_KEY = 'cbt-quiz-bank'

/** @returns {{questions: object[]}} */
function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { questions: [] }
    const parsed = JSON.parse(raw)
    return { questions: Array.isArray(parsed?.questions) ? parsed.questions : [] }
  } catch {
    return { questions: [] }
  }
}

/** @param {{questions: object[]}} data */
function writeAll(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

/** @returns {object[]} toàn bộ câu hỏi trong kho */
export function getBankQuestions() {
  return readAll().questions
}

/**
 * Lưu 1 câu hỏi (thêm mới hoặc cập nhật nếu trùng id).
 *
 * @param {object} question
 * @param {object} [meta] - { courseId, sessionNumber, topic }
 * @returns {object} câu hỏi sau khi lưu
 */
export function saveBankQuestion(question, meta = {}) {
  const { questions } = readAll()
  const saved = {
    ...question,
    ...meta,
    id: question.id || `bq-${Date.now()}`,
    updatedAt: new Date().toISOString(),
    createdAt: question.createdAt || new Date().toISOString(),
  }
  writeAll({ questions: [saved, ...questions.filter((q) => q.id !== saved.id)] })
  return saved
}

/**
 * Thêm nhiều câu hỏi 1 lượt (dùng sau khi AI sinh hoặc import Excel).
 *
 * @param {object[]} list
 * @param {object} [meta]
 * @returns {object[]} các câu đã lưu
 */
export function saveBankQuestions(list, meta = {}) {
  const { questions } = readAll()
  const stamp = Date.now().toString(36)
  const saved = list.map((q, i) => ({
    ...q,
    ...meta,
    id: q.id || `bq-${stamp}-${i}`,
    createdAt: q.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }))
  writeAll({ questions: [...saved, ...questions] })
  return saved
}

/**
 * @param {string} id
 * @returns {object|null}
 */
export function removeBankQuestion(id) {
  const { questions } = readAll()
  writeAll({ questions: questions.filter((q) => q.id !== id) })
  return getBankQuestions()
}
