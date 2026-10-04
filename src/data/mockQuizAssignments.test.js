/**
 * @file mockQuizAssignments.test.js — unit test store giao bài tập (P1.2).
 *
 * Trọng tâm: đảm bảo bài giao cho bệnh nhân thật sự tồn tại và ghi đè được
 * bản seed — đây chính là chỗ trước đây bị bỏ trống (`clientId: 'client-default'`
 * và parent chỉ `console.log`).
 */

import { beforeEach, describe, expect, it } from 'vitest'

import {
  assignQuiz,
  clearQuizAssignments,
  getSavedAssignments,
  getSavedQuizzes,
  mergeWithSeed,
  saveQuiz,
  updateAssignment,
} from '@/data/mockQuizAssignments'

/** Seed rút gọn từ quiz-assignments.json. */
const SEED = {
  quizzes: [{ id: 'quiz-1', title: 'Quiz 1', questions: [] }],
  assignments: [
    { id: 'qa-001', quizId: 'quiz-1', title: 'Quiz 1', clientId: 'client-001', status: 'assigned', score: null },
  ],
}

beforeEach(() => {
  localStorage.clear()
})

describe('mergeWithSeed', () => {
  it('trả về seed khi chưa có dữ liệu cục bộ', () => {
    const result = mergeWithSeed(SEED)
    expect(result.assignments).toHaveLength(1)
    expect(result.quizzes).toHaveLength(1)
  })

  it('chịu được seed undefined', () => {
    expect(mergeWithSeed(undefined)).toEqual({ assignments: [], quizzes: [] })
  })
})

describe('saveQuiz', () => {
  it('lưu quiz với id tự sinh khi chưa có', () => {
    const saved = saveQuiz({ title: 'Bài mới', questions: [] })
    expect(saved.id).toMatch(/^quiz-new-/)
    expect(getSavedQuizzes()).toHaveLength(1)
  })

  it('không tạo bản trùng khi lưu lại cùng id', () => {
    saveQuiz({ id: 'quiz-x', title: 'A', questions: [] })
    saveQuiz({ id: 'quiz-x', title: 'B', questions: [] })
    const list = getSavedQuizzes()
    expect(list).toHaveLength(1)
    expect(list[0].title).toBe('B')
  })

  it('giữ courseId / sessionNumber từ meta', () => {
    const saved = saveQuiz({ id: 'q1', title: 'X', questions: [] }, { courseId: 'cur-1', sessionNumber: 3 })
    expect(saved.courseId).toBe('cur-1')
    expect(saved.sessionNumber).toBe(3)
  })
})

describe('assignQuiz', () => {
  it('tạo MỘT assignment riêng cho mỗi bệnh nhân', () => {
    // `useMyAssignments` lọc theo clientId nên giao chung 1 bản ghi sẽ khiến
    // chỉ một người nhìn thấy bài.
    const quiz = saveQuiz({ id: 'quiz-9', title: 'Buổi 4', questions: [] })
    const created = assignQuiz(quiz, [
      { id: 'c-001', fullName: 'Minh Anh' },
      { id: 'c-002', fullName: 'Mai Anh' },
    ])

    expect(created).toHaveLength(2)
    expect(new Set(created.map((a) => a.clientId)).size).toBe(2)
    expect(created[0].clientId).toBe('c-001')
    expect(created[0].clientName).toBe('Minh Anh')
    expect(created[0].status).toBe('assigned')
    expect(created[0].score).toBeNull()
    expect(created[0].quizId).toBe('quiz-9')
  })

  it('mặc định hạn 7 ngày khi không truyền dueDate', () => {
    const quiz = saveQuiz({ id: 'q2', title: 'X', questions: [] })
    const [a] = assignQuiz(quiz, [{ id: 'c-001', fullName: 'A' }])
    const days = (new Date(a.dueDate) - Date.now()) / 86400000
    expect(days).toBeGreaterThan(6)
    expect(days).toBeLessThan(8)
  })

  it('dùng dueDate và sessionNumber được truyền vào', () => {
    const quiz = saveQuiz({ id: 'q3', title: 'X', questions: [] })
    const due = '2026-11-01T10:00:00.000Z'
    const [a] = assignQuiz(
      quiz,
      [{ id: 'c-001', fullName: 'A' }],
      { dueDate: due, sessionNumber: 2, courseId: 'cur-1', therapistId: 't-001' },
    )
    expect(a.dueDate).toBe(due)
    expect(a.sessionNumber).toBe(2)
    expect(a.courseId).toBe('cur-1')
    expect(a.therapistId).toBe('t-001')
  })
})

describe('updateAssignment', () => {
  it('đánh dấu hoàn thành kèm điểm', () => {
    const quiz = saveQuiz({ id: 'q4', title: 'X', questions: [] })
    const [a] = assignQuiz(quiz, [{ id: 'c-001', fullName: 'A' }])

    const updated = updateAssignment(a.id, { status: 'completed', score: 80 })
    expect(updated.status).toBe('completed')
    expect(updated.score).toBe(80)
    // Id không được đổi.
    expect(updated.id).toBe(a.id)
  })

  it('trả null khi không tìm thấy assignment', () => {
    expect(updateAssignment('khong-ton-tai', { score: 1 })).toBeNull()
  })
})

describe('mergeWithSeed sau khi giao', () => {
  it('assignment cục bộ xuất hiện bên cạnh seed, không mất bản seed', () => {
    const quiz = saveQuiz({ id: 'quiz-new-1', title: 'Bài mới', questions: [] })
    assignQuiz(quiz, [{ id: 'c-001', fullName: 'Minh Anh' }])

    const merged = mergeWithSeed(SEED)
    // 1 assignment seed + 1 assignment mới.
    expect(merged.assignments).toHaveLength(2)
    expect(merged.assignments.some((a) => a.id === 'qa-001')).toBe(true)
    // Quiz mới phải được resolve từ quizById.
    expect(merged.quizzes.some((q) => q.id === 'quiz-new-1')).toBe(true)
  })
})

describe('clearQuizAssignments', () => {
  it('xoá sạch dữ liệu cục bộ', () => {
    saveQuiz({ id: 'q5', title: 'X', questions: [] })
    clearQuizAssignments()
    expect(getSavedQuizzes()).toEqual([])
    expect(getSavedAssignments()).toEqual([])
  })
})
