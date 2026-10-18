/**
 * @file Tests for AI quiz generator.
 */

import { describe, it, expect } from 'vitest'

import {
  listAllQuestions,
  getQuestionsByCategory,
  generateQuiz,
  generateQuizFromHandouts,
  scoreQuiz,
  quizFeedback,
} from './aiQuizGen'

describe('listAllQuestions', () => {
  it('returns non-empty bank', () => {
    expect(listAllQuestions().length).toBeGreaterThan(10)
  })
})

describe('getQuestionsByCategory', () => {
  it('returns questions for given category', () => {
    const qs = getQuestionsByCategory('cognitive-distortions')
    expect(qs.length).toBeGreaterThan(0)
    expect(qs.every((q) => q.category === 'cognitive-distortions')).toBe(true)
  })
})

describe('generateQuiz', () => {
  it('returns N questions', () => {
    const quiz = generateQuiz({ count: 5 })
    expect(quiz).toHaveLength(5)
  })
  it('filters by categories', () => {
    const quiz = generateQuiz({ count: 10, categories: ['PMR'] })
    expect(quiz.every((q) => q.category === 'PMR')).toBe(true)
  })
  it('respects excludeIds', () => {
    const exclude = ['q-distortions-001']
    const quiz = generateQuiz({ count: 20, excludeIds: exclude })
    expect(quiz.some((q) => q.id === 'q-distortions-001')).toBe(false)
  })
})

describe('generateQuizFromHandouts', () => {
  it('generates quiz for thought record', () => {
    const quiz = generateQuizFromHandouts(['thought-record-7col', 'thought-record-3col'], 5)
    expect(quiz.length).toBeGreaterThan(0)
  })
})

describe('scoreQuiz', () => {
  it('scores correct answers', () => {
    const qs = [
      { id: 'q1', correctIndex: 1 },
      { id: 'q2', correctIndex: 0 },
    ]
    const result = scoreQuiz(qs, { q1: 1, q2: 0 })
    expect(result.score).toBe(2)
    expect(result.percentage).toBe(100)
  })

  it('scores partially', () => {
    const qs = [
      { id: 'q1', correctIndex: 1 },
      { id: 'q2', correctIndex: 0 },
    ]
    const result = scoreQuiz(qs, { q1: 1, q2: 1 })
    expect(result.score).toBe(1)
    expect(result.percentage).toBe(50)
  })
})

describe('quizFeedback', () => {
  it('gives excellent feedback for high score', () => {
    expect(quizFeedback(95)).toContain('Xuất sắc')
  })
  it('gives need more review for low score', () => {
    expect(quizFeedback(30)).toContain('ôn tập')
  })
})