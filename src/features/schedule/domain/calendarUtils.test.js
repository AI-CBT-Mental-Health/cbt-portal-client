/**
 * @file calendarUtils.test.js — unit tests for pure date helpers.
 */

import { describe, expect, it } from 'vitest'

import {
  addDays,
  addMonths,
  addWeeks,
  dayDiff,
  formatMonthRange,
  formatTime,
  formatVietnamese,
  formatWeekRange,
  getDayOfWeek,
  getHour,
  getIsoDayCode,
  getMinute,
  isSameDay,
  isSameMonth,
  minuteDiff,
  monthGrid,
  setTimeOfDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
  weekDays,
} from '@/features/schedule/domain/calendarUtils'

describe('startOfDay', () => {
  it('resets time to 00:00:00.000', () => {
    const d = new Date('2026-10-04T15:32:45.123Z')
    const start = startOfDay(d)
    expect(start.getHours()).toBe(0)
    expect(start.getMinutes()).toBe(0)
    expect(start.getSeconds()).toBe(0)
    expect(start.getMilliseconds()).toBe(0)
  })
})

describe('startOfMonth', () => {
  it('returns first day of month', () => {
    const start = startOfMonth('2026-10-15T10:00')
    expect(start.getDate()).toBe(1)
    expect(start.getMonth()).toBe(9) // October
    expect(start.getHours()).toBe(0)
  })
})

describe('startOfWeek', () => {
  it('returns Monday for any day in week', () => {
    // Sunday
    const sun = new Date('2026-10-04') // Sunday
    expect(startOfWeek(sun).getDay()).toBe(1) // Monday
    // Wednesday
    const wed = new Date('2026-10-07')
    expect(startOfWeek(wed).getDay()).toBe(1)
    // Monday itself
    const mon = new Date('2026-10-05')
    expect(startOfWeek(mon).getDay()).toBe(1)
  })
})

describe('addDays / addWeeks / addMonths', () => {
  it('addDays returns new Date', () => {
    const d = new Date('2026-10-04')
    const d2 = addDays(d, 5)
    expect(d2.getDate()).toBe(9)
    // original unchanged
    expect(d.getDate()).toBe(4)
  })
  it('addWeeks multiplies by 7', () => {
    const d = new Date('2026-10-04')
    expect(addWeeks(d, 2).getDate()).toBe(18)
  })
  it('addMonths handles end-of-month', () => {
    const d = new Date('2026-01-31')
    const d2 = addMonths(d, 1)
    expect(d2.getMonth()).toBe(2) // March (skipped Feb)
  })
})

describe('dayDiff / minuteDiff', () => {
  it('computes whole days', () => {
    const a = new Date('2026-10-10')
    const b = new Date('2026-10-04')
    expect(dayDiff(a, b)).toBe(6)
  })
  it('computes minutes', () => {
    const a = new Date('2026-10-04T10:30')
    const b = new Date('2026-10-04T10:00')
    expect(minuteDiff(a, b)).toBe(30)
  })
})

describe('monthGrid', () => {
  it('returns 42 dates starting from Monday', () => {
    const grid = monthGrid('2026-10-15')
    expect(grid).toHaveLength(42)
    expect(grid[0].getDay()).toBe(1) // Monday
    expect(grid[5].getDay()).toBe(6) // Saturday
    expect(grid[6].getDay()).toBe(0) // Sunday
  })
})

describe('weekDays', () => {
  it('returns 7 dates starting from Monday', () => {
    const days = weekDays('2026-10-07')
    expect(days).toHaveLength(7)
    expect(days[0].getDay()).toBe(1)
    expect(days[6].getDay()).toBe(0)
  })
})

describe('isSameDay / isSameMonth', () => {
  it('isSameDay ignores time', () => {
    expect(isSameDay('2026-10-04T09:00', '2026-10-04T22:00')).toBe(true)
    expect(isSameDay('2026-10-04T09:00', '2026-10-05T09:00')).toBe(false)
  })
  it('isSameMonth ignores day', () => {
    expect(isSameMonth('2026-10-01', '2026-10-31')).toBe(true)
    expect(isSameMonth('2026-10-01', '2026-11-01')).toBe(false)
  })
})

describe('getHour / getMinute / getDayOfWeek / getIsoDayCode', () => {
  it('getHour', () => {
    expect(getHour('2026-10-04T15:30')).toBe(15)
  })
  it('getMinute', () => {
    expect(getMinute('2026-10-04T15:30')).toBe(30)
  })
  it('getDayOfWeek', () => {
    expect(getDayOfWeek('2026-10-04')).toBe(0) // Sunday
    expect(getDayOfWeek('2026-10-05')).toBe(1) // Monday
  })
  it('getIsoDayCode', () => {
    expect(getIsoDayCode('2026-10-04')).toBe('SU')
    expect(getIsoDayCode('2026-10-05')).toBe('MO')
  })
})

describe('setTimeOfDay', () => {
  it('updates hours/minutes', () => {
    const d = new Date('2026-10-04T00:00')
    const d2 = setTimeOfDay(d, '14:30')
    expect(d2.getHours()).toBe(14)
    expect(d2.getMinutes()).toBe(30)
  })
  it('handles missing minutes', () => {
    const d = new Date('2026-10-04T00:00')
    const d2 = setTimeOfDay(d, '14')
    expect(d2.getHours()).toBe(14)
    expect(d2.getMinutes()).toBe(0)
  })
})

describe('Format helpers', () => {
  it('formatTime', () => {
    expect(formatTime('2026-10-04T09:30')).toBe('09:30')
    expect(formatTime('2026-10-04T14:05')).toBe('14:05')
  })
  it('formatVietnamese', () => {
    expect(formatVietnamese('2026-10-04')).toContain('CN') // Sunday
    expect(formatVietnamese('2026-10-04')).toContain('tháng 10')
  })
  it('formatWeekRange', () => {
    expect(formatWeekRange('2026-10-07')).toMatch(/^Tuần \d+-\d+\/\d+\/\d+$/)
  })
  it('formatMonthRange', () => {
    expect(formatMonthRange('2026-10-04')).toBe('Tháng 10/2026')
  })
})