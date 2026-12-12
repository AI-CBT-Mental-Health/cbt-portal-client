import { describe, expect, it } from 'vitest'

import { toExercisePatch } from './useExerciseMutations'

/**
 * Test cho `toExercisePatch` — chuẩn hoá form thành payload BE.
 *
 * Hợp đồng BE (`PATCH /api/v1/exercises/:id`):
 *  - `title` — chuỗi 1..500 ký tự, bắt buộc.
 *  - `description` — chuỗi tối đa 2000 hoặc `null`.
 *  - `dueDate` — `YYYY-MM-DD` hoặc `null` (không giới hạn hạn nộp).
 *  - `materials` / `rubric` / `allowLateSubmission` / `worksheetSnapshot` —
 *    tuỳ chọn, **chỉ gửi khi form có field đó** (PATCH chỉ ghi field được gửi).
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
    expect(toExercisePatch({ title: 'ABC', description: '   ', dueDate: '2026-12-10' })).toEqual({
      title: 'ABC',
      description: null,
      dueDate: '2026-12-10',
    })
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

  it('gửi kèm tài liệu và tiêu chí khi trang sửa chi tiết có chúng', () => {
    const patch = toExercisePatch({
      title: 'ABC',
      description: 'ghi chú',
      dueDate: '2026-12-10',
      allowLateSubmission: true,
      materials: [{ url: 'https://example.org/a.pdf', name: 'A' }],
      rubric: [{ id: 'r1', label: 'Đúng cấu trúc', maxScore: 10 }],
    })
    expect(patch).toMatchObject({
      allowLateSubmission: true,
      materials: [{ url: 'https://example.org/a.pdf', name: 'A' }],
      rubric: [{ id: 'r1', label: 'Đúng cấu trúc', maxScore: 10 }],
    })
  })

  it('gửi worksheetSnapshot để sửa bảng của bài chưa nộp', () => {
    const snapshot = { handoutId: 'h1', title: 'Bảng', fields: [] }
    expect(toExercisePatch({ title: 'ABC', worksheetSnapshot: snapshot })).toMatchObject({
      worksheetSnapshot: snapshot,
    })
  })

  it('không gửi field tuỳ chọn không có trong form — PATCH giữ nguyên field đó', () => {
    const patch = toExercisePatch({ title: 'ABC', description: '', dueDate: '' })
    expect(patch).not.toHaveProperty('materials')
    expect(patch).not.toHaveProperty('rubric')
    expect(patch).not.toHaveProperty('allowLateSubmission')
    expect(patch).not.toHaveProperty('worksheetSnapshot')
  })

  it('danh sách tài liệu rỗng vẫn được gửi để xoá hết tài liệu cũ', () => {
    expect(toExercisePatch({ title: 'ABC', materials: [] })).toMatchObject({ materials: [] })
  })
})
