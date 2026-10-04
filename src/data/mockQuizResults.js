/**
 * @file mockQuizResults — lưu kết quả quiz bệnh nhân tự chấm.
 *
 * VÌ SAO TÁCH FILE NÀY:
 * `ClientQuizAttemptPage` trước đây tự định nghĩa `STORAGE_KEY` + `saveResult`
 * riêng, còn therapist muốn xem kết quả lại không có đường đọc nào cả. Hai
 * đầu sử dụng nên phải dùng CHUNG đúng 1 tên key, nếu không một bên đổi key là
 * bên kia đọc rỗng mà không có lỗi nào báo.
 *
 * Mô hình: 1 assignment = 1 bản ghi kết quả.
 * - client ghi khi nộp bài (`saveQuizResult`)
 * - therapist đọc (`getQuizResults` / `getQuizResult`) ở tab "Kết quả quiz"
 *
 * Ghi chú về seed: `quiz-assignments.json` có sẵn `score` cho vài assignment
 * `completed`, nhưng KHÔNG có `perQuestion` — chi tiết từng câu chỉ được ghi
 * khi bệnh nhân thực sự nộp trong app. Giao diện phải chịu được việc thiếu
 * `perQuestion` thay vì giả định có.
 */

const STORAGE_KEY = 'cbt-quiz-results'

/**
 * @typedef {object} StoredResult
 * @property {number} score
 * @property {number} total
 * @property {number} percent
 * @property {boolean} [passed]
 * @property {object[]} [perQuestion] - chi tiết từng câu (chỉ có khi nộp trong app)
 * @property {string} completedAt
 */

/** @returns {Record<string, StoredResult>} map assignmentId → kết quả */
export function getQuizResults() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

/**
 * Kết quả của 1 assignment, hoặc `null` nếu chưa có.
 *
 * @param {string} assignmentId
 * @returns {StoredResult|null}
 */
export function getQuizResult(assignmentId) {
  const result = getQuizResults()[assignmentId]
  return result || null
}

/**
 * Ghi kết quả cho 1 assignment.
 *
 * Immutability: luôn trả mảng/object MỚI, không mutate dữ liệu cũ.
 *
 * @param {string} assignmentId
 * @param {Partial<StoredResult>} result - thường là output của `gradeQuiz`
 * @returns {StoredResult|null} bản đã lưu, `null` nếu ghi thất bại
 */
export function saveQuizResult(assignmentId, result) {
  const all = getQuizResults()
  const saved = {
    ...result,
    completedAt: new Date().toISOString(),
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...all, [assignmentId]: saved }))
    return saved
  } catch (e) {
    // Không ném lỗi ra UI: mất lịch sử chi tiết còn hơn chặn cả luồng nộp bài.
    console.warn('[Quiz] localStorage save failed:', e)
    return null
  }
}

/** Xoá toàn bộ lịch sử kết quả (dùng cho reset demo). */
export function clearQuizResults() {
  localStorage.removeItem(STORAGE_KEY)
}
