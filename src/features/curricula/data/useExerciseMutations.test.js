import { describe, expect, it } from 'vitest'

import { toExercisePatch } from './useExerciseMutations'

/**
 * Test cho `toExercisePatch` — chuẩn hoá form thành payload BE.
 *
 * Hợp đồng BE (`PATCH /api/v1/exercises/:id`):
 *  - `title` — chuỗi 1..500 ký tự, bắt buộc.
 *  - `description` — chuỗi tối đa 2000 hoặc `null`.
 *  - `dueDate` — `YYYY-MM-DD` hoặc `null` (không giới hạn hạn nộp).
 */
describe('toExercisePatch', () => {
  it('cắt khoảng trắng thừa ở tiêu đề và hướng dẫn', () => {
    expect(
      toExercisePatch({
        title: '  Thought Record  ',
        description: '  Điền hằng ngày  ',
        dueDate: '2026-12-10',
      }),
    ).toEqual({
      title: 'Thought Record',
      description: 'Điền hằng ngày',
      dueDate: '2026-12-10',
    })
  })

  it('đổi hướng dẫn rỗng thành null để xoá hướng dẫn cũ', () => {
    expect(
      toExercisePatch({ title: 'ABC', description: '   ', dueDate: '2026-12-10' }),
    ).toEqual({ title: 'ABC', description: null, dueDate: '2026-12-10' })
  })

  it('đổi hạn nộp rỗng thành null — không giới hạn hạn nộp', () => {
    expect(toExercisePatch({ title: 'ABC', description: 'ghi chú', dueDate: '' })).toEqual({
      title: 'ABC',
      description: 'ghi chú',
      dueDate: null,
    })
  })

  it('chịu được form thiếu field (undefined) mà không ném lỗi', () => {
    expect(toExercisePatch({})).toEqual({ title: '', description: null, dueDate: null })
  })
})
