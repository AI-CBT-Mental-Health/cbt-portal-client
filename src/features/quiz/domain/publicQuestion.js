/**
 * @file publicQuestion — chuẩn hoá câu hỏi từ BE về shape mà UI dùng.
 *
 * VÌ SAO CẦN: BE lưu phần đặc thù của từng dạng câu hỏi trong `payload`
 * (`{ options, blanks, pairs, items, wordPool, ... }`) và trả về đúng shape đó
 * cho client. Nhưng các `QuestionPlayer` đọc thẳng ở cấp câu
 * (`question.options`, `question.blanks`...) — đọc `question.options` sẽ là
 * `undefined` và làm sập render (`Cannot read properties of undefined`).
 *
 * `toPublicQuestion` của BE cũng xoá đáp án khỏi `payload` (`correctOptionId`,
 * `correctAnswers`...) nên hàm này KHÔNG được phục hồi bất kỳ đáp án nào.
 * Vì vậy các field đáp án phải có giá trị mặc định an toàn (mảng rỗng) để
 * player không crash khi hiển thị feedback.
 */

/**
 * Trường đặc thù theo dạng câu hỏi — thứ tự không quan trọng, chỉ cần biết
 * key nào có thể nằm trong `payload`.
 */
const PAYLOAD_KEYS = [
  'options',
  'blanks',
  'pairs',
  'items',
  'wordPool',
  'hotspots',
  'segments',
  'scale',
  'text',
  'image',
  'audio',
  'video',
  'transcript',
  'gridSize',
  'shuffleRight',
  'trueLabel',
  'falseLabel',
  'answerType',
  'answer',
  'pauseAtSec',
  'front',
  'back',
]

/**
 * Field đáp án mà BE xoá khỏi `payload`. Player cần chúng ở dạng mảng rỗng
 * để không crash khi hiển thị phần feedback sau khi nộp bài.
 */
const ANSWER_LIST_KEYS = [
  'correctOptionIds',
  'correctAnswers',
  'correctOrder',
  'correctSequence',
  'correctHotspotIds',
]

/**
 * Gộp `payload` lên cấp câu hỏi.
 *
 * Key đã tồn tại ở cấp câu (như `prompt`, `type`, `points`) được giữ nguyên;
 * các key đặc thù lấy từ `payload` khi chưa có ở cấp câu.
 *
 * @param {object} question - câu hỏi thô từ BE
 * @returns {object} câu hỏi có đủ field cho `QuestionPlayer`
 */
export function toPlayerQuestion(question) {
  if (!question || typeof question !== 'object') return question
  const payload = question.payload && typeof question.payload === 'object' ? question.payload : {}

  const merged = { ...question }
  for (const key of PAYLOAD_KEYS) {
    if (merged[key] === undefined && payload[key] !== undefined) {
      merged[key] = payload[key]
    }
  }
  for (const key of ANSWER_LIST_KEYS) {
    if (!Array.isArray(merged[key])) merged[key] = []
  }
  // Câu `audio`/`video` nhúng câu trả lời ở `answer` — payload của câu nhúng
  // cũng phải được gộp, nếu không player con sẽ không đọc được `options`.
  if (merged.answer && typeof merged.answer === 'object') {
    merged.answer = toPlayerQuestion(merged.answer)
  }
  return merged
}

/**
 * Chuẩn hoá cả danh sách câu hỏi.
 *
 * @param {object[]} questions
 * @returns {object[]}
 */
export function toPlayerQuestions(questions) {
  if (!Array.isArray(questions)) return []
  return questions.map(toPlayerQuestion)
}
