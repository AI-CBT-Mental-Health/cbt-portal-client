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
