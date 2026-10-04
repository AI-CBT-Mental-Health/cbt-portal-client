/**
 * @file recurringEngine.test.js — unit tests for recurring rule expansion.
 */

import { describe, expect, it } from 'vitest'

import { expandRecurring, materializeRule, nextOccurrence, toRrule } from '@/features/schedule/domain/recurringEngine'

const WEEKLY_MON = {
  id: 'weekly-mon',
  frequency: 'weekly',
  interval: 1,
  byDay: ['MO'],
  timeOfDay: '09:00',
  count: 4,
  startDate: null,
  endDate: '2026-12-31T00:00:00+07:00',
  exceptions: [],
}

const BIWEEKLY_WED_FRI = {
  id: 'biweekly',
  frequency: 'weekly',
  interval: 1,
  byDay: ['WE', 'FR'],
  timeOfDay: '14:00',
  count: 5,
  exceptions: [],
}

const DAILY_WITH_EXCEPTION = {
  id: 'daily',
  frequency: 'daily',
  interval: 1,
  byDay: [],
  timeOfDay: '08:00',
  count: 5,
  startDate: '2026-10-01T00:00:00+07:00',
  endDate: '2026-10-10T00:00:00+07:00',
  exceptions: ['2026-10-03T08:00:00+07:00', '2026-10-04T08:00:00+07:00'],
}

const MONTHLY_RULE = {
  id: 'monthly',
  frequency: 'monthly',
  interval: 1,
  byDay: [],
  timeOfDay: '10:00',
  count: 3,
  startDate: '2026-01-15T00:00:00+07:00',
  exceptions: [],
}

describe('expandRecurring', () => {
  it('returns correct count for weekly-Monday', () => {
    const occ = expandRecurring(WEEKLY_MON, '2026-10-01', '2026-12-31')
    expect(occ.length).toBeGreaterThanOrEqual(4)
    occ.slice(0, 4).forEach((d) => {
      expect(d.getDay()).toBe(1) // Monday
    })
  })

  it('sets time of day correctly', () => {
    const occ = expandRecurring(WEEKLY_MON, '2026-10-01', '2026-12-31')
    expect(occ[0].getHours()).toBe(9)
    expect(occ[0].getMinutes()).toBe(0)
  })

  it('respects count limit', () => {
    const occ = expandRecurring({ ...WEEKLY_MON, count: 2 }, '2026-10-01', '2026-12-31')
    expect(occ).toHaveLength(2)
  })

  it('matches multiple byDay (Wed + Fri)', () => {
    const occ = expandRecurring(BIWEEKLY_WED_FRI, '2026-10-01', '2026-11-30')
    const days = occ.map((d) => d.getDay())
    expect(days.every((d) => d === 3 || d === 5)).toBe(true)
  })

  it('skips exceptions', () => {
    const occ = expandRecurring(DAILY_WITH_EXCEPTION, '2026-10-01', '2026-10-10')
    const dates = occ.map((d) => d.toDateString())
    expect(dates).not.toContain('Sun Oct 03 2026')
    expect(dates).not.toContain('Mon Oct 04 2026')
  })

  it('monthly rule fires on same day each month', () => {
    const occ = expandRecurring(MONTHLY_RULE, '2026-01-01', '2026-06-30')
    expect(occ.length).toBeGreaterThanOrEqual(3)
    occ.slice(0, 3).forEach((d) => {
      expect(d.getDate()).toBe(15)
    })
  })

  it('returns empty array for invalid rule', () => {
    expect(expandRecurring(null, '2026-10-01', '2026-12-31')).toEqual([])
  })
})

describe('materializeRule', () => {
  it('produces session objects with proper ids and dates', () => {
    const sessions = materializeRule(WEEKLY_MON, '2026-10-01', '2026-11-30', {
      title: 'Buổi CBT',
      counselorId: 'c1',
    })
    expect(sessions.length).toBeGreaterThan(0)
    expect(sessions[0]).toMatchObject({
      title: 'Buổi CBT',
      counselorId: 'c1',
      recurringRuleId: 'weekly-mon',
    })
    expect(sessions[0].id).toMatch(/^weekly-mon-occ-\d+$/)
    expect(new Date(sessions[0].scheduledAt).getDay()).toBe(1)
  })
})

describe('nextOccurrence', () => {
  it('finds next occurrence after a date', () => {
    const occ = nextOccurrence(WEEKLY_MON, '2026-10-15T10:00')
    expect(occ).not.toBeNull()
    expect(occ.getDay()).toBe(1)
  })

  it('returns null when no occurrences', () => {
    // Rule with past endDate
    const pastRule = { ...WEEKLY_MON, endDate: '2020-01-01T00:00:00Z' }
    expect(nextOccurrence(pastRule, '2026-10-15')).toBeNull()
  })
})

describe('toRrule', () => {
  it('generates RFC-like RRULE string', () => {
    const r = toRrule(WEEKLY_MON)
    expect(r).toContain('FREQ=WEEKLY')
    expect(r).toContain('BYDAY=MO')
  })

  it('includes interval', () => {
    const r = toRrule({ ...WEEKLY_MON, interval: 2 })
    expect(r).toContain('INTERVAL=2')
  })

  it('includes count', () => {
    const r = toRrule(WEEKLY_MON)
    expect(r).toContain('COUNT=4')
  })
})