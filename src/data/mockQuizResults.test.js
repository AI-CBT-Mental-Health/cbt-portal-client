/**
 * @file mockQuizResults.test.js — unit test store kết quả quiz tự chấm.
 *
 * Trọng tâm: kết quả phải sống sót qua vòng đọc lại từ localStorage, và phải
 * đọc được dữ liệu hỏng mà không làm sập cả trang therapist.
 */

import { beforeEach, describe, expect, it } from 'vitest'

import {
  clearQuizResults,
  getQuizResult,
  getQuizResults,
  saveQuizResult,
} from '@/data/mockQuizResults'

beforeEach(() => {
  localStorage.clear()
})

describe('getQuizResults', () => {
  it('trả object rỗng khi chưa có gì', () => {
    expect(getQuizResults()).toEqual({})
  })

  it('trả object rỗng khi JSON hỏng', () => {
    localStorage.setItem('cbt-quiz-results', '{khong-hanh-le')
    expect(getQuizResults()).toEqual({})
  })

  it('trả object rỗng khi dữ liệu là mảng', () => {
    localStorage.setItem('cbt-quiz-results', '[1,2,3]')
    expect(getQuizResults()).toEqual({})
  })
})

describe('saveQuizResult', () => {
  it('ghi và đọc lại được', () => {
    const saved = saveQuizResult('qa-001', { score: 8, total: 10, percent: 80 })
    expect(saved.percent).toBe(80)
    expect(saved.completedAt).toBeTruthy()
    expect(getQuizResult('qa-001').percent).toBe(80)
  })

  it('giữ perQuestion để therapist xem chi tiết từng câu', () => {
    const perQuestion = [{ id: 'q1', isCorrect: true, earned: 1, points: 1 }]
    saveQuizResult('qa-001', { score: 1, total: 1, percent: 100, perQuestion })
    expect(getQuizResult('qa-001').perQuestion).toEqual(perQuestion)
  })

  it('ghi đè kết quả cũ của cùng 1 assignment, không nhân bản', () => {
    saveQuizResult('qa-001', { percent: 30 })
    saveQuizResult('qa-001', { percent: 90 })
    const all = getQuizResults()
    expect(Object.keys(all)).toEqual(['qa-001'])
    expect(all['qa-001'].percent).toBe(90)
  })

  it('không làm mất kết quả của assignment khác', () => {
    saveQuizResult('qa-001', { percent: 90 })
    saveQuizResult('qa-002', { percent: 50 })
    expect(getQuizResult('qa-001').percent).toBe(90)
    expect(getQuizResult('qa-002').percent).toBe(50)
  })

  it('không mutate object kết quả đầu vào', () => {
    const input = { percent: 70 }
    saveQuizResult('qa-001', input)
    expect(input).toEqual({ percent: 70 })
    expect(input.completedAt).toBeUndefined()
  })
})

describe('getQuizResult', () => {
  it('trả null cho assignment chưa nộp', () => {
    expect(getQuizResult('qa-999')).toBeNull()
  })
})

describe('clearQuizResults', () => {
  it('xoá sạch lịch sử', () => {
    saveQuizResult('qa-001', { percent: 90 })
    clearQuizResults()
    expect(getQuizResults()).toEqual({})
  })
})
