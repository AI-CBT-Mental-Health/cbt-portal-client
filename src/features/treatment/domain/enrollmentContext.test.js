/**
 * @file Tests for enrollmentContext — resolve chương trình/buổi bệnh nhân đang trị.
 *
 * Fixture dùng **id curriculum thật** cho `courseId` của buổi hẹn
 * (`curriculum-depression-001`), không phải slug cũ (`depression-cbt`).
 * Lý do: BE đã dịch slug sang id thật ngay ở route (`FE_COURSE_ID_ALIASES`),
 * nên `GET /schedule/sessions` luôn trả id thật. Test dùng slug sẽ pass nhờ
 * shim cũ rồi hỏng ngay khi xoá shim — đúng cái bẫy mà `idBridge` từng che.
 */

import { describe, it, expect } from 'vitest'

import {
  inferCourseIdFromSchedule,
  listClientEnrollments,
  resolveEnrolledCurriculum,
  resolveFromScheduleSession,
  sessionsOfClient,
} from './enrollmentContext'

const CURRICULA = [
  { id: 'curriculum-depression-001', title: 'CBT Trầm cảm', sessions: [{ number: 1 }, { number: 2 }] },
  { id: 'curriculum-anxiety-001', title: 'CBT Lo âu', sessions: [{ number: 1 }] },
  { id: 'curriculum-panic-ptsd-001', title: 'CBT PTSD', sessions: [{ number: 1 }] },
]

const at = (d, h) => `2026-09-${d}T${h}:00:00+07:00`

const SESSIONS = [
  { id: 's1', clientId: 'c-001', courseId: 'curriculum-depression-001', sessionNumber: 1, scheduledAt: at('01', '09') },
  { id: 's2', clientId: 'c-001', courseId: 'curriculum-depression-001', sessionNumber: 2, scheduledAt: at('08', '09') },
  { id: 's3', clientId: 'c-001', courseId: 'curriculum-depression-001', sessionNumber: 3, scheduledAt: at('15', '09') },
  { id: 's4', clientId: 'c-002', courseId: 'curriculum-anxiety-001', sessionNumber: 1, scheduledAt: at('02', '09') },
  { id: 's5', clientId: 'c-003', sessionNumber: 0, scheduledAt: at('03', '09') },
  { id: 's6', clientId: null, courseId: 'curriculum-depression-001', sessionNumber: 1, scheduledAt: at('04', '09') },
]

describe('sessionsOfClient', () => {
  it('returns sessions sorted by time, oldest first', () => {
    const result = sessionsOfClient(SESSIONS, 'c-001')
    expect(result.map((s) => s.id)).toEqual(['s1', 's2', 's3'])
  })

  it('returns empty for unknown client', () => {
    expect(sessionsOfClient(SESSIONS, 'c-999')).toEqual([])
  })

  it('returns empty for missing clientId', () => {
    expect(sessionsOfClient(SESSIONS, undefined)).toEqual([])
  })

  /**
   * REGRESSION: trước đây `isSameClient` cho phép `client-001` khớp `c-001` vì
   * cùng số thứ tự. Nay phải tách bạch — nếu không, dữ liệu của 2 bệnh nhân
   * khác sẽ trộn vào cùng một hồ sơ mà không có lỗi nào báo.
   */
  it('KHÔNG khớp id khác hệ (client-001 ≠ c-001)', () => {
    expect(sessionsOfClient(SESSIONS, 'client-001')).toHaveLength(0)
  })
})

describe('inferCourseIdFromSchedule', () => {
  it('returns the most frequent courseId', () => {
    expect(inferCourseIdFromSchedule(SESSIONS, 'c-001')).toBe('curriculum-depression-001')
  })

  it('returns null when every session is intake (no courseId)', () => {
    expect(inferCourseIdFromSchedule(SESSIONS, 'c-003')).toBeNull()
  })

  it('returns null for client with no sessions', () => {
    expect(inferCourseIdFromSchedule(SESSIONS, 'c-404')).toBeNull()
  })

  it('ignores sessions with null clientId (group sessions)', () => {
    expect(inferCourseIdFromSchedule(SESSIONS, 'c-404')).toBeNull()
  })
})

describe('resolveEnrolledCurriculum', () => {
  it('prefers enrolledCourseId over schedule', () => {
    const client = { id: 'c-001', enrolledCourseId: 'curriculum-anxiety-001' }
    const r = resolveEnrolledCurriculum({ client, sessions: SESSIONS, curricula: CURRICULA })
    expect(r.courseId).toBe('curriculum-anxiety-001')
    expect(r.source).toBe('enrolledCourseId')
  })

  it('falls back to schedule when enrolledCourseId absent', () => {
    const r = resolveEnrolledCurriculum({
      client: { id: 'c-001' },
      sessions: SESSIONS,
      curricula: CURRICULA,
    })
    expect(r.courseId).toBe('curriculum-depression-001')
    expect(r.source).toBe('schedule')
    expect(r.curriculum.title).toBe('CBT Trầm cảm')
  })

  it('falls back to schedule when enrolledCourseId points to missing curriculum', () => {
    const client = { id: 'c-001', enrolledCourseId: 'curriculum-gone' }
    const r = resolveEnrolledCurriculum({ client, sessions: SESSIONS, curricula: CURRICULA })
    expect(r.source).toBe('schedule')
  })

  it('returns nulls for intake-only client (therapist picks manually)', () => {
    const r = resolveEnrolledCurriculum({
      client: { id: 'c-003' },
      sessions: SESSIONS,
      curricula: CURRICULA,
    })
    expect(r).toEqual({ curriculum: null, courseId: null, sessionNumber: null, source: null })
  })

  it('returns nulls when client undefined', () => {
    const r = resolveEnrolledCurriculum({ sessions: SESSIONS, curricula: CURRICULA })
    expect(r.curriculum).toBeNull()
  })
})

describe('resolveFromScheduleSession', () => {
  it('maps schedule courseId to curriculum + sessionNumber', () => {
    const r = resolveFromScheduleSession({
      session: { courseId: 'curriculum-depression-001', sessionNumber: 3 },
      curricula: CURRICULA,
    })
    expect(r.curriculum.id).toBe('curriculum-depression-001')
    expect(r.sessionNumber).toBe(3)
    expect(r.source).toBe('schedule')
  })

  it('returns nulls for intake session (sessionNumber 0)', () => {
    const r = resolveFromScheduleSession({ session: { sessionNumber: 0 }, curricula: CURRICULA })
    expect(r).toEqual({ curriculum: null, courseId: null, sessionNumber: null, source: null })
  })

  it('still resolves curriculum when sessionNumber missing', () => {
    const r = resolveFromScheduleSession({
      session: { courseId: 'curriculum-anxiety-001' },
      curricula: CURRICULA,
    })
    expect(r.courseId).toBe('curriculum-anxiety-001')
    expect(r.sessionNumber).toBeNull()
  })

  /**
   * Slug cũ (`depression-cbt`) không còn được tra ở FE. Nếu FE tự dịch thì
   * phải dịch ở cả 2 chiều và lệch với BE; giữ 1 nguồn dịch ở server rồi trả
   * id thật cho FE là ít chỗ sai nhất.
   */
  it('returns nulls for legacy slug courseId (BE phải dịch trước)', () => {
    const r = resolveFromScheduleSession({
      session: { courseId: 'depression-cbt', sessionNumber: 2 },
      curricula: CURRICULA,
    })
    expect(r.curriculum).toBeNull()
    expect(r.source).toBeNull()
  })

  it('returns nulls for null session', () => {
    expect(resolveFromScheduleSession({ session: null, curricula: CURRICULA }).curriculum).toBeNull()
  })
})

describe('listClientEnrollments', () => {
  it('returns one row with the latest sessionNumber', () => {
    const rows = listClientEnrollments({
      client: { id: 'c-001' },
      sessions: SESSIONS,
      curricula: CURRICULA,
    })
    expect(rows).toHaveLength(1)
    expect(rows[0].courseId).toBe('curriculum-depression-001')
    expect(rows[0].sessionNumber).toBe(3)
    expect(rows[0].primary).toBe(true)
  })

  it('returns empty for intake-only client', () => {
    const rows = listClientEnrollments({
      client: { id: 'c-003' },
      sessions: SESSIONS,
      curricula: CURRICULA,
    })
    expect(rows).toEqual([])
  })

  it('puts enrolledCourseId first even when absent from schedule', () => {
    const client = { id: 'c-001', enrolledCourseId: 'curriculum-panic-ptsd-001' }
    const rows = listClientEnrollments({ client, sessions: SESSIONS, curricula: CURRICULA })
    expect(rows[0].courseId).toBe('curriculum-panic-ptsd-001')
    expect(rows[0].primary).toBe(true)
  })

  it('marks only one row as primary when client has 2 courses', () => {
    const sessions = [
      ...SESSIONS,
      { id: 'x1', clientId: 'c-009', courseId: 'curriculum-anxiety-001', sessionNumber: 1, scheduledAt: at('01', '09') },
      { id: 'x2', clientId: 'c-009', courseId: 'curriculum-anxiety-001', sessionNumber: 2, scheduledAt: at('08', '09') },
      { id: 'x3', clientId: 'c-009', courseId: 'curriculum-depression-001', sessionNumber: 1, scheduledAt: at('15', '09') },
    ]
    const rows = listClientEnrollments({
      client: { id: 'c-009' },
      sessions,
      curricula: CURRICULA,
    })
    expect(rows).toHaveLength(2)
    expect(rows.filter((r) => r.primary)).toHaveLength(1)
    // anxiety có 2 buổi > depression 1 buổi → anxiety là chính
    expect(rows.find((r) => r.primary).courseId).toBe('curriculum-anxiety-001')
  })

  it('handles empty inputs', () => {
    expect(listClientEnrollments({ client: null, sessions: [], curricula: [] })).toEqual([])
  })
})