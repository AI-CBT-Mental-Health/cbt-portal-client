/**
 * @file homeworkNormalize.test — chuẩn hoá bài tập + quiz về 1 shape.
 *
 * Bug gốc: 2 backend tách đôi có 2 enum status khác nhau
 * (`assigned|in_progress|submitted|graded` vs `assigned|in_progress|completed`),
 * UI phải rẽ nhánh ở mọi chỗ và dễ sinh link sai (bệnh nhân bấm
 * `/client/exercises` mà bài quiz ở `/client/quizzes`).
 */

import { describe, expect, it } from 'vitest'

import {
  fromExercise,
  fromQuizAssignment,
  mergeHomework,
  normalizeExerciseStatus,
  normalizeQuizStatus,
} from '@/features/exercises/domain/homeworkNormalize'

describe('normalizeQuizStatus', () => {
  it('giữ nguyên assigned / in_progress', () => {
    expect(normalizeQuizStatus('assigned')).toBe('assigned')
    expect(normalizeQuizStatus('in_progress')).toBe('in_progress')
  })

  it('completed → graded (quiz tự chấm khi nộp)', () => {
    expect(normalizeQuizStatus('completed')).toBe('graded')
  })

  it('status lạ → assigned', () => {
    expect(normalizeQuizStatus('whatever')).toBe('assigned')
    expect(normalizeQuizStatus(undefined)).toBe('assigned')
  })
})

describe('normalizeExerciseStatus', () => {
  it('giữ nguyên cả 4 trạng thái của exercise', () => {
    expect(normalizeExerciseStatus('assigned')).toBe('assigned')
    expect(normalizeExerciseStatus('in_progress')).toBe('in_progress')
    expect(normalizeExerciseStatus('submitted')).toBe('submitted')
    expect(normalizeExerciseStatus('graded')).toBe('graded')
  })
})

describe('fromExercise', () => {
  it('map field + chuẩn hoá status', () => {
    const item = fromExercise({
      id: 'e1',
      clientId: 'c1',
      title: 'Nhật ký suy nghĩ',
      dueDate: '2026-11-20',
      sessionNumber: 3,
      status: 'submitted',
      submittedAt: '2026-11-10T08:00:00Z',
      gradeScore: 8,
      gradeFeedback: 'Tốt',
    })

    expect(item).toMatchObject({
      id: 'e1',
      source: 'exercise',
      title: 'Nhật ký suy nghĩ',
      dueDate: '2026-11-20',
      sessionNumber: 3,
      status: 'submitted',
      gradeScore: 8,
      gradeFeedback: 'Tốt',
    })
  })

  it('thiếu title → có nhãn dự phòng', () => {
    expect(fromExercise({ id: 'e2' }).title).toBe('Bài tập')
  })
})

describe('fromQuizAssignment', () => {
  it('dùng quizTitle (BE đã JOIN) và map score', () => {
    const item = fromQuizAssignment({
      id: 'q1',
      clientId: 'c1',
      quizTitle: 'Trắc nghiệm CBT tuần 3',
      dueDate: '2026-11-18',
      sessionId: 4,
      status: 'completed',
      score: 85,
      completedAt: '2026-11-12T09:00:00Z',
    })

    expect(item).toMatchObject({
      id: 'q1',
      source: 'quiz',
      title: 'Trắc nghiệm CBT tuần 3',
      dueDate: '2026-11-18',
      sessionNumber: 4,
      status: 'graded',
      score: 85,
      completedAt: '2026-11-12T09:00:00Z',
    })
  })

  it('thiếu quizTitle → nhãn dự phòng', () => {
    expect(fromQuizAssignment({ id: 'q2' }).title).toBe('Bài kiểm tra')
  })
})

describe('mergeHomework', () => {
  it('gộp 2 nguồn, đánh dấu source để UI phân biệt', () => {
    const merged = mergeHomework(
      [{ id: 'e1', title: 'Bài tập 1', status: 'assigned', dueDate: '2026-11-20' }],
      [{ id: 'q1', quizTitle: 'Quiz 1', status: 'assigned', dueDate: '2026-11-19' }],
    )

    expect(merged).toHaveLength(2)
    expect(merged.map((m) => m.source).sort()).toEqual(['exercise', 'quiz'])
  })

  it('sắp xếp: đang làm → mới giao → đã nộp → đã chấm', () => {
    const merged = mergeHomework(
      [
        { id: 'e-graded', title: 'A', status: 'graded' },
        { id: 'e-assigned', title: 'B', status: 'assigned' },
      ],
      [
        { id: 'q-inprogress', quizTitle: 'C', status: 'in_progress' },
        { id: 'q-completed', quizTitle: 'D', status: 'completed' },
      ],
    )

    expect(merged.map((m) => m.id)).toEqual([
      'q-inprogress',
      'e-assigned',
      'e-graded',
      'q-completed',
    ])
  })

  it('trong cùng nhóm: bài sắp hạn nhất lên trước', () => {
    const merged = mergeHomework(
      [
        { id: 'late', title: 'Muộn', status: 'assigned', dueDate: '2026-12-01' },
        { id: 'soon', title: 'Sớm', status: 'assigned', dueDate: '2026-11-15' },
      ],
      [],
    )
    expect(merged[0].id).toBe('soon')
  })

  it('bài không hạn nằm cuối', () => {
    const merged = mergeHomework(
      [
        { id: 'nodate', title: 'Không hạn', status: 'assigned', dueDate: null },
        { id: 'dated', title: 'Có hạn', status: 'assigned', dueDate: '2026-11-15' },
      ],
      [],
    )
    expect(merged[0].id).toBe('dated')
  })

  it('dữ liệu rỗng → mảng rỗng, không lỗi', () => {
    expect(mergeHomework([], [])).toEqual([])
    expect(mergeHomework(undefined, undefined)).toEqual([])
  })
})
