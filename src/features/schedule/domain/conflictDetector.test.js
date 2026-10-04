/**
 * @file conflictDetector.test.js — unit tests for conflict detection.
 */

import { describe, expect, it } from 'vitest'

import {
  detectConflicts,
  detectConflictsForSession,
  detectSeverity,
  getOverlapMinutes,
  groupConflictsByCounselor,
  hasConflict,
} from '@/features/schedule/domain/conflictDetector'

const make = (id, start, duration, counselorId = 'c1', clientId = 'k1') => ({
  id,
  scheduledAt: start,
  duration,
  counselorId,
  clientId,
})

describe('getOverlapMinutes', () => {
  it('returns 0 for non-overlapping', () => {
    const a = make('a', '2026-10-04T09:00', 60)
    const b = make('b', '2026-10-04T10:00', 60)
    expect(getOverlapMinutes(a, b)).toBe(0)
  })

  it('returns full overlap when same time', () => {
    const a = make('a', '2026-10-04T09:00', 60)
    const b = make('b', '2026-10-04T09:00', 60)
    expect(getOverlapMinutes(a, b)).toBe(60)
  })

  it('returns partial overlap', () => {
    const a = make('a', '2026-10-09T09:00', 60) // ends 10:00
    const b = make('b', '2026-10-09T09:30', 60) // ends 10:30 → overlap 30min
    expect(getOverlapMinutes(a, b)).toBe(30)
  })

  it('returns 0 for adjacent (no overlap)', () => {
    const a = make('a', '2026-10-09T09:00', 60) // ends 10:00
    const b = make('b', '2026-10-09T10:00', 60) // starts 10:00
    expect(getOverlapMinutes(a, b)).toBe(0)
  })
})

describe('detectConflicts', () => {
  it('returns empty array when no overlaps', () => {
    const sessions = [
      make('a', '2026-10-04T09:00', 60),
      make('b', '2026-10-04T10:00', 60),
    ]
    expect(detectConflicts(sessions)).toEqual([])
  })

  it('detects conflict for same counselor', () => {
    const sessions = [
      make('a', '2026-10-04T09:00', 60, 'c1'),
      make('b', '2026-10-04T09:30', 60, 'c1'),
    ]
    const conflicts = detectConflicts(sessions)
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0].overlapMin).toBe(30)
  })

  it('does NOT detect conflict for different counselors', () => {
    const sessions = [
      make('a', '2026-10-04T09:00', 60, 'c1'),
      make('b', '2026-10-04T09:30', 60, 'c2'),
    ]
    expect(detectConflicts(sessions)).toEqual([])
  })

  it('detects multiple conflicts', () => {
    const sessions = [
      make('a', '2026-10-04T09:00', 60, 'c1'),
      make('b', '2026-10-04T09:30', 60, 'c1'),
      make('c', '2026-10-04T10:00', 60, 'c1'),
    ]
    const conflicts = detectConflicts(sessions)
    expect(conflicts.length).toBeGreaterThanOrEqual(1)
  })
})

describe('detectConflictsForSession', () => {
  it('excludes self', () => {
    const sessions = [make('a', '2026-10-04T09:00', 60, 'c1')]
    const newOne = { ...sessions[0] } // same id, same time
    expect(detectConflictsForSession(newOne, sessions)).toEqual([])
  })

  it('finds conflicts with other sessions', () => {
    const sessions = [make('a', '2026-10-04T09:00', 60, 'c1')]
    const newOne = make('new', '2026-10-04T09:30', 60, 'c1')
    const conflicts = detectConflictsForSession(newOne, sessions)
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0].overlapMin).toBe(30)
  })

  it('only same counselor', () => {
    const sessions = [make('a', '2026-10-04T09:00', 60, 'c1')]
    const newOne = make('new', '2026-10-04T09:30', 60, 'c2')
    expect(detectConflictsForSession(newOne, sessions)).toEqual([])
  })
})

describe('groupConflictsByCounselor', () => {
  it('groups by counselorId', () => {
    const conflicts = [
      { sessionA: { counselorId: 'c1' }, sessionB: { counselorId: 'c1' }, overlapMin: 30 },
      { sessionA: { counselorId: 'c1' }, sessionB: { counselorId: 'c1' }, overlapMin: 15 },
      { sessionA: { counselorId: 'c2' }, sessionB: { counselorId: 'c2' }, overlapMin: 60 },
    ]
    const map = groupConflictsByCounselor(conflicts)
    expect(map.get('c1')).toHaveLength(2)
    expect(map.get('c2')).toHaveLength(1)
  })
})

describe('detectSeverity', () => {
  it('returns none for 0', () => {
    expect(detectSeverity(0)).toBe('none')
  })
  it('returns warning for < 15 min', () => {
    expect(detectSeverity(10)).toBe('warning')
  })
  it('returns error for >= 15 min', () => {
    expect(detectSeverity(15)).toBe('error')
    expect(detectSeverity(60)).toBe('error')
  })
})

describe('hasConflict', () => {
  it('returns true when conflict exists', () => {
    const sessions = [make('a', '2026-10-04T09:00', 60, 'c1')]
    const newOne = make('new', '2026-10-04T09:30', 60, 'c1')
    expect(hasConflict(newOne, sessions)).toBe(true)
  })
  it('returns false when no conflict', () => {
    const sessions = [make('a', '2026-10-04T09:00', 60, 'c1')]
    const newOne = make('new', '2026-10-04T11:00', 60, 'c1')
    expect(hasConflict(newOne, sessions)).toBe(false)
  })
})