/**
 * @file quizGrader — pure logic chấm điểm cho 14 dạng câu hỏi.
 *
 * Pattern: checkAnswer(question, userAnswer) → boolean
 *          getCorrectAnswer(question) → unknown (để hiển thị)
 *          gradeQuiz(questions, answers) → { score, total, percent, perQuestion, passed }
 *
 * Các dạng không có "đáp án đúng" (flashcard, likert, wheel) sẽ trả về isCorrect = true
 * vì chúng là self-assessed (người chơi tự đánh giá).
 */

import {
  isPairCorrect,
  memoryCardIdOf,
  MEMORY_MATCHED,
} from './matchingAnswer'
import { quizSchema } from './quizSchema'

/* ============================================================
 * Dispatch tables
 * ============================================================ */

const checkByType = {
  mcq: function checkMcq(q, ans) {
    return ans === q.correctOptionId
  },
  multi: function checkMulti(q, ans) {
    if (!Array.isArray(ans)) return false
    const correct = new Set(q.correctOptionIds)
    const user = new Set(ans)
    if (correct.size !== user.size) return false
    for (const id of correct) if (!user.has(id)) return false
    return true
  },
  truefalse: function checkTrueFalse(q, ans) {
    return ans === q.correct
  },
  matching: function checkMatching(q, ans) {
    if (!ans || typeof ans !== 'object') return false
    for (const pair of q.pairs) {
      if (!isPairCorrect(ans, pair)) return false
    }
    return true
  },
  fillblank: function checkFillBlank(q, ans) {
    if (!ans || typeof ans !== 'object') return false
    for (const blank of q.blanks) {
      const userText = (ans[blank.id] || '').trim()
      if (!userText) return false
      const accepted = blank.caseSensitive
        ? blank.correctAnswers
        : blank.correctAnswers.map((a) => a.toLowerCase())
      const testText = blank.caseSensitive ? userText : userText.toLowerCase()
      if (!accepted.includes(testText)) return false
    }
    return true
  },
  ordering: function checkOrdering(q, ans) {
    if (!Array.isArray(ans) || ans.length !== q.correctOrder.length) return false
    for (let i = 0; i < q.correctOrder.length; i++) {
      if (ans[i] !== q.correctOrder[i]) return false
    }
    return true
  },
  wordbank: function checkWordBank(q, ans) {
    if (!Array.isArray(ans) || ans.length !== q.correctSequence.length) return false
    for (let i = 0; i < q.correctSequence.length; i++) {
      if (ans[i] !== q.correctSequence[i]) return false
    }
    return true
  },
  flashcard: function checkFlashcard(_q, _ans) {
    return true
  },
  hotspot: function checkHotspot(q, ans) {
    if (!Array.isArray(ans)) return false
    const correct = new Set(q.correctHotspotIds)
    const user = new Set(ans)
    if (correct.size !== user.size) return false
    for (const id of correct) if (!user.has(id)) return false
    return true
  },
  likert: function checkLikert(_q, _ans) {
    return true
  },
  audio: function checkAudio(q, ans) {
    if (!q.answer) return true
    return checkByType[q.answerType](q.answer, ans)
  },
  video: function checkVideo(q, ans) {
    if (!q.answer) return true
    return checkByType[q.answerType](q.answer, ans)
  },
  memory: function checkMemory(q, ans) {
    if (!ans || typeof ans !== 'object') return false
    for (const pair of q.pairs) {
      // Player đánh dấu 'matched' trên CẢ 2 thẻ khi ghép đúng.
      if (ans[memoryCardIdOf(pair, 'FIRST')] !== MEMORY_MATCHED) return false
      if (ans[memoryCardIdOf(pair, 'SECOND')] !== MEMORY_MATCHED) return false
    }
    return true
  },
  wheel: function checkWheel(_q, _ans) {
    return true
  },
}

const correctByType = {
  mcq: function correctMcq(q) {
    return q.options.find((o) => o.id === q.correctOptionId) || null
  },
  multi: function correctMulti(q) {
    return q.options.filter((o) => q.correctOptionIds.includes(o.id))
  },
  truefalse: function correctTrueFalse(q) {
    return q.correct
  },
  matching: function correctMatching(q) {
    return q.pairs.map((p) => ({ left: p.left, right: p.right }))
  },  fillblank: function correctFillBlank(q) {
    return q.blanks.map((b) => b.correctAnswers[0])
  },
  ordering: function correctOrdering(q) {
    return q.items.map((i) => i.text)
  },
  wordbank: function correctWordBank(q) {
    return q.correctSequence
  },
  flashcard: function correctFlashcard(q) {
    return { front: q.front, back: q.back }
  },
  hotspot: function correctHotspot(q) {
    return q.hotspots.filter((h) => q.correctHotspotIds.includes(h.id))
  },
  likert: function correctLikert(q) {
    return q.scale
  },
  audio: function correctAudio(q) {
    return q.answer ? correctByType[q.answerType](q.answer) : null
  },
  video: function correctVideo(q) {
    return q.answer ? correctByType[q.answerType](q.answer) : null
  },
  memory: function correctMemory(q) {
    return q.pairs
  },
  wheel: function correctWheel(q) {
    return q.segments
  },
}

/* ============================================================
 * Public API
 * ============================================================ */

/**
 * Check if a user answer is correct.
 * @param {object} question
 * @param {*} userAnswer
 * @returns {boolean}
 */
export function checkAnswer(question, userAnswer) {
  const checker = checkByType[question.type]
  if (!checker) {
    console.warn(`No checker for question type: ${question.type}`)
    return false
  }
  return checker(question, userAnswer)
}

/**
 * Get the correct answer (for display in feedback).
 * @param {object} question
 * @returns {*}
 */
export function getCorrectAnswer(question) {
  const fn = correctByType[question.type]
  if (!fn) return null
  return fn(question)
}

/**
 * Grade a full quiz attempt.
 * @param {object[]} questions - array of question objects
 * @param {object} answers - { [questionId]: userAnswer }
 * @param {object} [options] - { passingScore: 70 }
 * @returns {{ score: number, total: number, percent: number, perQuestion: object[], passed: boolean }}
 */
export function gradeQuiz(questions, answers, options = {}) {
  const { passingScore = 70 } = options
  let score = 0
  let total = 0
  const perQuestion = []

  for (const q of questions) {
    total += q.points || 1
    const userAnswer = answers?.[q.id]
    const isCorrect = checkAnswer(q, userAnswer)
    const earned = isCorrect ? q.points || 1 : 0
    score += earned
    perQuestion.push({
      id: q.id,
      type: q.type,
      isCorrect,
      earned,
      points: q.points || 1,
      userAnswer,
      correctAnswer: getCorrectAnswer(q),
      explanation: q.explanation,
    })
  }

  const percent = total > 0 ? Math.round((score / total) * 100) : 0

  return {
    score,
    total,
    percent,
    perQuestion,
    passed: percent >= passingScore,
  }
}

/**
 * Validate a quiz structure with Zod.
 * @param {object} quiz
 * @returns {{ success: boolean, errors?: string[] }}
 */
export function validateQuiz(quiz) {
  const result = quizSchema.safeParse(quiz)
  if (result.success) return { success: true }
  return {
    success: false,
    errors: result.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`),
  }
}
