import { describe, expect, it } from 'vitest'

import {
  countByStatus,
  effectiveStatus,
  filterAssignments,
  isOverdue,
  statusMeta,
  summarize,
} from './assignmentFilters'

const NOW = new Date('2026-10-05T00:00:00Z')

describe('isOverdue', () => {
  it('quá hạn khi hạn nộp đã qua và chưa nộp', () => {
    expect(isOverdue({ status: 'assigned', dueDate: '2026-10-01T00:00:00Z' }, NOW)).toBe(true)
  })

  it('không quá hạn nếu đã nộp dù hạn đã qua', () => {
    expect(isOverdue({ status: 'completed', dueDate: '2026-01-01T00:00:00Z' }, NOW)).toBe(false)
  })

  it('không quá hạn nếu chưa tới hạn', () => {
    expect(isOverdue({ status: 'assigned', dueDate: '2026-12-01T00:00:00Z' }, NOW)).toBe(false)
  })

  it('không quá hạn khi thiếu hạn nộp', () => {
    expect(isOverdue({ status: 'assigned' }, NOW)).toBe(false)
  })
})

describe('effectiveStatus', () => {
  it('chuẩn hoá "pending" của seed về "assigned"', () => {
    expect(effectiveStatus({ status: 'pending' }, NOW)).toBe('assigned')
  })

  it('ưu tiên completed hơn overdue', () => {
    expect(effectiveStatus({ status: 'completed', dueDate: '2026-01-01T00:00:00Z' }, NOW))
      .toBe('completed')
  })

  it('quá hạn thắng "đang làm"', () => {
    expect(effectiveStatus({ status: 'in_progress', dueDate: '2026-10-01T00:00:00Z' }, NOW))
      .toBe('overdue')
  })
})

describe('statusMeta', () => {
  it('trả nhãn tiếng Việt + variant tương ứng', () => {
    expect(statusMeta({ status: 'completed' }, NOW)).toEqual({ label: 'Đã nộp', variant: 'success' })
    expect(statusMeta({ status: 'assigned', dueDate: '2026-01-01T00:00:00Z' }, NOW))
      .toEqual({ label: 'Quá hạn', variant: 'danger' })
    expect(statusMeta({ status: 'in_progress', dueDate: '2026-12-01T00:00:00Z' }, NOW))
      .toEqual({ label: 'Đang làm', variant: 'warning' })
  })
})

describe('filterAssignments', () => {
  const rows = [
    { id: '1', title: 'Buổi 3 — Distortion', clientName: 'Nguyễn Minh Anh', courseId: 'a', status: 'completed', score: 80 },
    { id: '2', title: 'Buổi 4 — PMR', clientName: 'Trần Quốc Bảo', courseId: 'b', status: 'assigned', dueDate: '2026-10-01T00:00:00Z' },
    { id: '3', title: 'Từ khoá thuật ngữ', clientName: 'Nguyễn Minh Anh', courseId: 'a', status: 'in_progress', dueDate: '2026-12-01T00:00:00Z' },
  ]

  it('lọc theo trạng thái đã chuẩn hoá', () => {
    expect(filterAssignments(rows, { status: 'overdue', now: NOW }).map((a) => a.id)).toEqual(['2'])
    expect(filterAssignments(rows, { status: 'completed', now: NOW }).map((a) => a.id)).toEqual(['1'])
  })

  it('status "all" trả về mọi dòng', () => {
    expect(filterAssignments(rows, { status: 'all', now: NOW })).toHaveLength(3)
  })

  it('tìm kiếm không phân biệt hoa thường, theo tên lẫn tên bệnh nhân', () => {
    expect(filterAssignments(rows, { search: 'distortion', now: NOW }).map((a) => a.id)).toEqual(['1'])
    expect(filterAssignments(rows, { search: 'bảo', now: NOW }).map((a) => a.id)).toEqual(['2'])
  })

  it('lọc theo courseId', () => {
    expect(filterAssignments(rows, { courseId: 'a', now: NOW }).map((a) => a.id)).toEqual(['1', '3'])
  })
})

describe('countByStatus', () => {
  it('đếm đủ 4 trạng thái + all', () => {
    const rows = [
      { status: 'completed' },
      { status: 'assigned', dueDate: '2026-01-01T00:00:00Z' },
      { status: 'in_progress', dueDate: '2026-12-01T00:00:00Z' },
      { status: 'pending' },
    ]
    expect(countByStatus(rows, NOW)).toEqual({
      all: 4, completed: 1, overdue: 1, in_progress: 1, assigned: 1,
    })
  })
})

describe('summarize', () => {
  it('tính điểm trung bình chỉ trên bài có điểm', () => {
    const rows = [
      { status: 'completed', score: 80 },
      { status: 'completed', score: 100 },
      { status: 'completed', score: null },
      { status: 'assigned', dueDate: '2026-01-01T00:00:00Z' },
    ]
    expect(summarize(rows, NOW)).toEqual({
      total: 4, completed: 3, pending: 1, overdue: 1, avgScore: 90,
    })
  })

  it('avgScore null khi chưa bài nào có điểm', () => {
    expect(summarize([{ status: 'assigned' }], NOW).avgScore).toBeNull()
  })
})
