import { describe, expect, it } from 'vitest'

import { daysUntilDue, dueTone, isActive, isDone, progressOf } from './exercises'

const NOW = new Date(2026, 9, 30, 15, 0, 0)

describe('daysUntilDue', () => {
  it('trả null khi không có hạn', () => {
    expect(daysUntilDue(null, NOW)).toBeNull()
    expect(daysUntilDue('', NOW)).toBeNull()
    expect(daysUntilDue('không phải ngày', NOW)).toBeNull()
  })

  it('đếm theo ngày lịch, không theo giờ', () => {
    expect(daysUntilDue('2026-10-30', NOW)).toBe(0)
    expect(daysUntilDue('2026-10-31', NOW)).toBe(1)
    expect(daysUntilDue('2026-11-05', NOW)).toBe(6)
    expect(daysUntilDue('2026-10-27', NOW)).toBe(-3)
  })

  it('chấp nhận ISO datetime từ BE', () => {
    expect(daysUntilDue('2026-11-02T00:00:00.000Z', NOW)).toBe(3)
  })

  it('không lệch khi đi qua ngày đổi giờ mùa hè', () => {
    expect(daysUntilDue('2026-04-02', new Date(2026, 2, 28, 23, 59))).toBe(5)
  })
})

describe('dueTone', () => {
  it('phân loại theo mức khẩn', () => {
    expect(dueTone(null)).toBe('none')
    expect(dueTone(-1)).toBe('overdue')
    expect(dueTone(0)).toBe('soon')
    expect(dueTone(2)).toBe('soon')
    expect(dueTone(3)).toBe('later')
  })
})

describe('isActive / isDone / progressOf', () => {
  const list = [
    { status: 'assigned' },
    { status: 'in_progress' },
    { status: 'submitted' },
    { status: 'graded' },
    { status: 'graded' },
  ]

  it('chia trạng thái thành đang cần làm và đã xong', () => {
    expect(list.filter(isActive)).toHaveLength(2)
    expect(list.filter(isDone)).toHaveLength(3)
  })

  it('tiến độ = đã nộp hoặc đã chấm trên tổng', () => {
    expect(progressOf(list)).toEqual({ done: 3, total: 5 })
    expect(progressOf([])).toEqual({ done: 0, total: 0 })
  })
})
