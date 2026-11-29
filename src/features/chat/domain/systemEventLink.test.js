import { describe, expect, it } from 'vitest'

import { resolveSystemEventLink } from './systemEventLink.js'

describe('resolveSystemEventLink', () => {
  it('opens the exact appointment room for each participant role', () => {
    const linkTarget =
      '/therapist/clients/client-1/courses/course-1?sessionNumber=2&appointmentId=s1&tab=room'
    expect(resolveSystemEventLink({ linkTarget, viewerRole: 'client' })).toBe(
      '/client/sessions/courses/course-1?sessionNumber=2&appointmentId=s1&tab=room',
    )
    expect(resolveSystemEventLink({ linkTarget, viewerRole: 'therapist' })).toBe(linkTarget)
  })
  it('client + curriculum → /client/sessions', () => {
    expect(resolveSystemEventLink({ kind: 'curriculum', viewerRole: 'client' })).toBe(
      '/client/sessions',
    )
  })

  it('client + quiz → /client/sessions?tab=mine', () => {
    expect(resolveSystemEventLink({ kind: 'quiz', viewerRole: 'client' })).toBe(
      '/client/sessions?tab=mine',
    )
  })

  it('client + linkTarget hợp lệ (/client/sessions) → giữ nguyên', () => {
    expect(
      resolveSystemEventLink({
        kind: 'curriculum',
        linkTarget: '/client/sessions',
        viewerRole: 'client',
      }),
    ).toBe('/client/sessions')
  })

  it('client + linkTarget hợp lệ (/client/sessions?tab=mine) → giữ nguyên', () => {
    expect(
      resolveSystemEventLink({
        kind: 'quiz',
        linkTarget: '/client/sessions?tab=mine',
        viewerRole: 'client',
      }),
    ).toBe('/client/sessions?tab=mine')
  })

  it('client + linkTarget sâu hơn (/client/sessions/sess-003) → bị từ chối, fallback theo kind', () => {
    expect(
      resolveSystemEventLink({
        kind: 'curriculum',
        linkTarget: '/client/sessions/sess-003',
        viewerRole: 'client',
      }),
    ).toBe('/client/sessions')
  })

  it('client + URL ngoài → bị từ chối', () => {
    expect(
      resolveSystemEventLink({
        kind: 'quiz',
        linkTarget: 'https://evil.example/x',
        viewerRole: 'client',
      }),
    ).toBe('/client/sessions?tab=mine')
  })

  it('therapist + curriculum → /therapist/courses?tab=personal', () => {
    expect(resolveSystemEventLink({ kind: 'curriculum', viewerRole: 'therapist' })).toBe(
      '/therapist/courses?tab=personal',
    )
  })

  it('therapist + quiz → /therapist/assignments', () => {
    expect(resolveSystemEventLink({ kind: 'quiz', viewerRole: 'therapist' })).toBe(
      '/therapist/assignments',
    )
  })

  it('staff KHÔNG bao giờ bị đưa vào /client/* dù linkTarget là route client', () => {
    expect(
      resolveSystemEventLink({
        kind: 'curriculum',
        linkTarget: '/client/sessions',
        viewerRole: 'therapist',
      }),
    ).toBe('/therapist/courses?tab=personal')
  })

  it('routes durable cancellation notices to the exact course for each viewer', () => {
    const linkTarget = '/therapist/clients/client-1/courses/course-1'
    expect(
      resolveSystemEventLink({ kind: 'curriculum', linkTarget, viewerRole: 'therapist' }),
    ).toBe(linkTarget)
    expect(resolveSystemEventLink({ kind: 'curriculum', linkTarget, viewerRole: 'client' })).toBe(
      '/client/sessions/courses/course-1',
    )
    expect(
      resolveSystemEventLink({ kind: 'curriculum', linkTarget, viewerRole: 'supervisor' }),
    ).toBe('/supervisor/clients/client-1/courses/course-1')
  })

  it('supervisor → /supervisor/clients', () => {
    expect(resolveSystemEventLink({ kind: 'curriculum', viewerRole: 'supervisor' })).toBe(
      '/supervisor/clients',
    )
    expect(resolveSystemEventLink({ kind: 'quiz', viewerRole: 'supervisor' })).toBe(
      '/supervisor/clients',
    )
  })

  it('admin → /admin/courses', () => {
    expect(resolveSystemEventLink({ kind: 'curriculum', viewerRole: 'admin' })).toBe(
      '/admin/courses',
    )
    expect(resolveSystemEventLink({ kind: 'quiz', viewerRole: 'admin' })).toBe('/admin/courses')
  })

  it('vai trò lạ / undefined → fallback staff (không phải route client)', () => {
    expect(resolveSystemEventLink({ kind: 'curriculum' })).toBe('/therapist/courses?tab=personal')
    expect(resolveSystemEventLink({ kind: 'quiz', viewerRole: 'observer' })).toBe(
      '/therapist/assignments',
    )
  })

  it('kind lạ → coi như curriculum', () => {
    expect(resolveSystemEventLink({ kind: 'unknown', viewerRole: 'client' })).toBe(
      '/client/sessions',
    )
  })
})
