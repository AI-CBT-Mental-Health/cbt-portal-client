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

/**
 * Fixture session tối thiểu.
 *
 * `detectConflicts` cố ý BỎ QUA session không có `title`/`clientName` (fix
 * banner "Buổi "" trùng với """). Fixture này đặt `title` để session tham gia
 * thật sự vào vòng so sánh — không có nó thì mọi case "phát hiện conflict" đều
 * rỗng và test pass/fail sai lệch với ý nghĩa.
 */
const make = (id, start, duration, counselorId = 'c1', clientId = 'k1') => ({
  id,
  scheduledAt: start,
  duration,
  counselorId,
  clientId,
  title: `Buổi ${id}`,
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

describe('cancelled appointments release their time slot', () => {
  it.each(['client', 'therapist'])(
    'ignores a session cancelled by %s in every conflict entry point',
    (cancelledBy) => {
      const cancelled = { ...make('old', '2026-12-03T14:00', 50), status: 'cancelled', cancelledBy }
      const replacement = { ...make('new', '2026-12-03T14:00', 50), status: 'proposed' }
      expect(detectConflicts([cancelled, replacement])).toEqual([])
      expect(detectConflicts([replacement, cancelled])).toEqual([])
      expect(detectConflictsForSession(replacement, [cancelled])).toEqual([])
      expect(detectConflictsForSession(cancelled, [replacement])).toEqual([])
      expect(hasConflict(replacement, [cancelled])).toBe(false)
    },
  )

  it.each(['scheduled', 'proposed', 'in_progress'])(
    'still detects overlap with %s appointments',
    (status) => {
      const existing = { ...make('old', '2026-12-03T14:00', 50), status }
      const replacement = make('new', '2026-12-03T14:00', 50)
      expect(detectConflicts([existing, replacement])).toHaveLength(1)
      expect(hasConflict(replacement, [existing])).toBe(true)
    },
  )
})

describe('detectConflicts', () => {
  it('returns empty array when no overlaps', () => {
    const sessions = [make('a', '2026-10-04T09:00', 60), make('b', '2026-10-04T10:00', 60)]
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

  // BUG P0 đã gặp trong thực tế: `buildDraft` của `ClientDossierDrawer` quên
  // gắn `counselorId` cho buổi mới, dẫn đến filter `s.counselorId ===
  // newSession.counselorId` loại hết existing sessions ra → conflicts luôn
  // `[]` → chặn lưu không hoạt động → user vẫn tạo buổi trùng được.
  //
  // Test này là "canary" để bảo vệ logic: nếu ai đó refactor lại detector
  // mà quên xử lý counselorId, test sẽ đỏ và buộc phải xử lý.
  it('treats draft without counselorId as "any counselor" (returns 0 — caller phải set)', () => {
    // Tài liệu hóa hành vi hiện tại: draft thiếu counselorId → không match
    // với bất kỳ session nào (vì existing đều có counselorId). Caller PHẢI
    // gắn counselorId cho draft trước khi gọi detector — test dưới sẽ
    // chứng minh: gắn đúng → phát hiện trùng.
    const sessions = [make('a', '2026-10-04T09:00', 60, 'c1')]
    const newOne = { id: 'new', scheduledAt: '2026-10-04T09:30:00+07:00', duration: 60 } // thiếu counselorId
    expect(detectConflictsForSession(newOne, sessions)).toEqual([])
  })

  it('matches khi draft gắn counselorId khớp với existing (regression test cho bug drawer)', () => {
    // Đây là happy path SAU khi fix `buildDraft`. Nếu test này fail → chắc
    // chắn caller đã quên gắn counselorId hoặc filter đã bị thay đổi.
    const sessions = [make('a', '2026-10-04T09:00', 60, 'counselor-1')]
    const newOne = make('new', '2026-10-04T09:30', 60, 'counselor-1')
    const conflicts = detectConflictsForSession(newOne, sessions)
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0].overlapMin).toBe(30)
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
