import { describe, expect, it } from 'vitest'

import { organizeAssignments } from './assignments'

const NOW = new Date(2026, 9, 30, 12, 0, 0)
const a = (id, status, dueDate, extra = {}) => ({ id, status, dueDate, ...extra })

describe('organizeAssignments', () => {
  it('danh sách rỗng hoặc không phải mảng thì không có bài nào', () => {
    expect(organizeAssignments([], NOW)).toEqual({ next: null, rest: [], completed: [], total: 0 })
    expect(organizeAssignments(undefined, NOW).total).toBe(0)
  })

  it('bài quá hạn xếp trước bài còn hạn', () => {
    const { next, rest } = organizeAssignments(
      [a('future', 'assigned', '2026-12-01'), a('late', 'assigned', '2026-10-01')],
      NOW,
    )
    expect(next.id).toBe('late')
    expect(rest.map((x) => x.id)).toEqual(['future'])
  })

  it('bài hạn hôm nay không bị coi là quá hạn và vẫn đứng trước bài ngày mai', () => {
    const { next } = organizeAssignments(
      [a('tomorrow', 'assigned', '2026-10-31'), a('today', 'in_progress', '2026-10-30')],
      NOW,
    )
    expect(next.id).toBe('today')
  })

  it('bài không có hạn đi sau mọi bài có hạn', () => {
    const { next, rest } = organizeAssignments(
      [a('none', 'assigned', null), a('dated', 'assigned', '2030-01-01')],
      NOW,
    )
    expect(next.id).toBe('dated')
    expect(rest[0].id).toBe('none')
  })

  it('bài đã hoàn thành không bao giờ là next và tách riêng', () => {
    const out = organizeAssignments([a('done', 'completed', '2026-01-01', { score: 90 })], NOW)
    expect(out.next).toBeNull()
    expect(out.completed).toHaveLength(1)
    expect(out.total).toBe(1)
  })

  it('bài hoàn thành mới nhất lên đầu', () => {
    const { completed } = organizeAssignments(
      [
        a('old', 'completed', '2026-01-01', { completedAt: '2026-01-02T00:00:00Z' }),
        a('new', 'completed', '2026-01-01', { completedAt: '2026-03-02T00:00:00Z' }),
      ],
      NOW,
    )
    expect(completed.map((x) => x.id)).toEqual(['new', 'old'])
  })

  it('không làm thay đổi mảng đầu vào', () => {
    const input = [a('b', 'assigned', '2026-12-01'), a('a', 'assigned', '2026-11-01')]
    const snapshot = input.map((x) => x.id)
    organizeAssignments(input, NOW)
    expect(input.map((x) => x.id)).toEqual(snapshot)
  })
})
