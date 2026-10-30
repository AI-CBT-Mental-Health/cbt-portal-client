import { describe, expect, it } from 'vitest'

import {
  computeStreak,
  countLoggedDays,
  formatShortDate,
  recentDays,
  toBackendMood,
  toMoodValue,
} from './moods'

// Thứ Sáu 30/10/2026, giữa trưa để không dính ranh giới múi giờ.
const NOW = new Date(2026, 9, 30, 12, 0, 0)
const log = (loggedOn, mood = 6) => ({ id: loggedOn, loggedOn, mood })

describe('toMoodValue', () => {
  it('đổi thang 0-10 về 1-5 và chặn biên', () => {
    expect(toMoodValue(0)).toBe(1)
    expect(toMoodValue(5)).toBe(3)
    expect(toMoodValue(10)).toBe(5)
    expect(toMoodValue(99)).toBe(5)
    expect(toMoodValue(-4)).toBe(1)
  })

  it('giá trị không hợp lệ rơi về mức giữa', () => {
    expect(toMoodValue('abc')).toBe(3)
    expect(toMoodValue(undefined)).toBe(3)
  })
})

describe('toBackendMood', () => {
  it('đổi 1-5 sang số nguyên 0-10', () => {
    expect([1, 2, 3, 4, 5].map(toBackendMood)).toEqual([0, 3, 5, 8, 10])
    expect(Number.isInteger(toBackendMood(2))).toBe(true)
  })

  it('lưu rồi đọc lại ra đúng mức đã chọn', () => {
    for (const value of [1, 2, 3, 4, 5]) {
      expect(toMoodValue(toBackendMood(value))).toBe(value)
    }
  })

  it('đọc được cả giá trị nguyên BE có thể đã làm tròn xuống', () => {
    expect(toMoodValue(2)).toBe(2)
    expect(toMoodValue(7)).toBe(4)
  })
})

describe('computeStreak', () => {
  it('đếm liên tiếp từ hôm nay', () => {
    const logs = [log('2026-10-30'), log('2026-10-29'), log('2026-10-28'), log('2026-10-26')]
    expect(computeStreak(logs, NOW)).toBe(3)
  })

  it('hôm nay chưa ghi thì tính từ hôm qua', () => {
    expect(computeStreak([log('2026-10-29'), log('2026-10-28')], NOW)).toBe(2)
  })

  it('đứt chuỗi khi cả hôm nay lẫn hôm qua đều trống', () => {
    expect(computeStreak([log('2026-10-27')], NOW)).toBe(0)
    expect(computeStreak([], NOW)).toBe(0)
  })

  it('nhiều log cùng ngày chỉ tính một lần', () => {
    const logs = [log('2026-10-30'), { ...log('2026-10-30'), id: 'dup' }, log('2026-10-29')]
    expect(computeStreak(logs, NOW)).toBe(2)
    expect(countLoggedDays(logs)).toBe(2)
  })

  it('đi qua ranh giới tháng', () => {
    const logs = [log('2026-11-01'), log('2026-10-31'), log('2026-10-30')]
    expect(computeStreak(logs, new Date(2026, 10, 1, 12))).toBe(3)
  })
})

describe('recentDays', () => {
  it('trả 7 ngày cũ → mới, ngày cuối là hôm nay', () => {
    const days = recentDays([log('2026-10-30', 10), log('2026-10-28', 0)], 7, NOW)
    expect(days).toHaveLength(7)
    expect(days[0].iso).toBe('2026-10-24')
    expect(days[6]).toMatchObject({ iso: '2026-10-30', isToday: true, value: 5, weekday: 'T6' })
    expect(days[4]).toMatchObject({ iso: '2026-10-28', value: 1 })
    expect(days[5].value).toBeNull()
    expect(days.filter((d) => d.isToday)).toHaveLength(1)
  })
})

describe('formatShortDate', () => {
  it('dùng "Hôm nay"/"Hôm qua" và ngày đầy đủ cho phần còn lại', () => {
    expect(formatShortDate('2026-10-30', NOW)).toBe('Hôm nay')
    expect(formatShortDate('2026-10-29', NOW)).toBe('Hôm qua')
    expect(formatShortDate('2026-10-01', NOW)).toBe('01/10/2026')
  })
})
