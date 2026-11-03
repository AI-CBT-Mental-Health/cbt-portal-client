/**
 * @file aiQuizAdapter — wrap aiQuizGen.js (đã có 18KB) thành Question[] format.
 *
 * Cho phép therapist dùng nút "AI tạo" để generate quiz từ session content.
 *
 * Inputs:
 * - session text (objectives + agenda + ghi chú tình trạng bệnh nhân)
 * - count, types filter
 *
 * Output: Question[] (compatible với quizSchema)
 */

import { generateQuiz, generateQuizFromHandouts, getQuestionCategories } from './aiQuizGen'

/**
 * Generate quiz từ session content (text).
 * @param {object} options
 * @param {string} options.text - session content (objectives/agenda/notes joined)
 * @param {number} [options.count=5]
 * @param {string[]} [options.types] - filter question types
 * @returns {object[]} questions in new schema format
 */
export function generateQuizFromText({ text = '', count = 5, types = null } = {}) {
  // Map text → category for aiQuizGen
  const category = inferCategory(text)
  const options = { count, categories: category ? [category] : null }

  const mcqQuestions = generateQuiz(options)
  return mcqQuestions.map(convertToNewSchema)
}

/**
 * Generate quiz từ danh sách handout IDs đã hoàn thành.
 * @param {string[]} completedHandoutIds
 * @param {number} count
 * @returns {object[]}
 */
export function generateQuizFromCompletedHandouts(completedHandoutIds, count = 5) {
  const questions = generateQuizFromHandouts(completedHandoutIds, count)
  return questions.map(convertToNewSchema)
}

/**
 * Infer category from text content (best-effort).
 */
function inferCategory(text) {
  const lower = text.toLowerCase()
  if (lower.includes('thought record') || lower.includes('suy nghĩ')) return 'thought-record'
  if (lower.includes('distortion') || lower.includes('cognitive')) return 'cognitive-distortions'
  if (lower.includes('pmr') || lower.includes('muscle')) return 'PMR'
  if (lower.includes('breathing') || lower.includes('thở')) return 'deep-breathing'
  if (lower.includes('abc') || lower.includes('antecedent')) return 'ABC'
  if (lower.includes('solved') || lower.includes('giải quyết')) return 'SOLVED'
  if (lower.includes('exposure') || lower.includes('sud')) return 'exposure'
  return 'general-cbt'
}

/**
 * Chuẩn hoá câu hỏi do LLM trả về về shape mà `QuizBuilder` + BE dùng.
 *
 * BUG P0 đã sửa: LLM (kimi-k3) trả `{ type, content, options[], correctAnswer }`
 * — đúng như schema `QuizGenLlmSchema` ở BE. Nhưng `QuizBuilder`/BE đòi
 * `prompt` + `correctOptionId` (id trỏ vào option), nên câu hỏi AI sinh ra
 * bị `prompt: ''` → `POST /quizzes` trả 422 `questions.N.prompt too small`
 * → bác sĩ không giao được bài AI tạo.
 *
 * Hàm này là nơi duy nhất biết về khác biệt đó:
 *   - `content` → `prompt`
 *   - `options[]` → `options[{ id, text }]` (id giữ nguyên để `correctAnswer`
 *     khớp; `correct: true` cũng được dùng khi LLM không chỉ đích danh)
 *   - `correctAnswer` → `correctOptionId` (mcq) / `correctOptionIds` (multi) /
 *     `correct` (truefalse) / `correctAnswers` (fillblank)
 *
 * @param {object} q - 1 câu từ LLM
 * @param {number} index - thứ tự câu, dùng để sinh id khi thiếu
 * @returns {object} câu hỏi theo shape của `QuizBuilder`
 */
export function normalizeLlmQuestion(q, index) {
  const type = q?.type || 'mcq'
  const prompt = String(q?.content ?? q?.prompt ?? '').trim()
  const explanation = String(q?.explanation ?? '').trim()
  const id = `ai-q-${Date.now()}-${index}`

  const options = (q?.options || [])
    .map((o, i) => ({
      id: String(o?.id || `${id}-o${i + 1}`),
      text: String(o?.text ?? '').trim(),
      correct: o?.correct === true,
    }))
    .filter((o) => o.text)

  const rawCorrect = q?.correctAnswer
  const correctOptionIds = options
    .filter((o) => o.correct || (rawCorrect != null && String(rawCorrect) === o.id))
    .map((o) => o.id)

  const base = { id, type, prompt, points: 1, explanation }

  switch (type) {
    case 'multi':
      return { ...base, options, correctOptionIds }
    case 'truefalse':
      return { ...base, correct: String(rawCorrect).toLowerCase() === 'true' }
    case 'fillblank':
      return {
        ...base,
        text: prompt,
        blanks: [
          {
            id: `${id}-b1`,
            correctAnswers: String(rawCorrect ?? '')
              .split('|')
              .map((a) => a.trim())
              .filter(Boolean),
            caseSensitive: false,
          },
        ],
      }
    default:
      return { ...base, options, correctOptionId: correctOptionIds[0] ?? options[0]?.id ?? '' }
  }
}

/**
 * Convert old format (aiQuizGen) to new schema (quizSchema).
 * Old: { id, category, question, options[], correctIndex, explanation }
 * New: { id, type:'mcq', prompt, options[{id,text}], correctOptionId, points, explanation }
 */
function convertToNewSchema(old) {
  return {
    id: old.id,
    type: 'mcq',
    prompt: old.question,
    points: 1,
    explanation: old.explanation,
    options: old.options.map((text, i) => ({
      id: `${old.id}-o${i + 1}`,
      text,
    })),
    correctOptionId: `${old.id}-o${(old.correctIndex || 0) + 1}`,
  }
}

export { getQuestionCategories }
