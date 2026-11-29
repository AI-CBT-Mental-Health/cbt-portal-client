import { describe, expect, it } from 'vitest'

import { notificationTarget } from './notificationTarget'
describe('notification destinations', () => {
  it('opens the exact appointment even outside the visible calendar range', () => {
    const target = notificationTarget(
      {
        eventType: 'session_confirmed',
        context: JSON.stringify({
          data: { sessionId: 's-1', scheduledAt: '2026-12-20T09:00:00Z' },
        }),
      },
      '/therapist',
    )
    expect(target).toContain('/therapist/schedule?sessionId=s-1&date=2026-12-20')
    expect(target).toContain('notificationTarget=s-1')
  })
  it('keeps the client lesson deep link', () => {
    expect(
      notificationTarget(
        {
          eventType: 'session_proposed',
          context: {
            actionUrl: '/client/sessions/courses/c1?sessionNumber=2&appointmentId=s1',
            data: { sessionId: 's1' },
          },
        },
        '/client',
      ),
    ).toContain('appointmentId=s1')
  })
  it('rejects external destinations', () => {
    expect(
      notificationTarget(
        { eventType: 'session_confirmed', context: { actionUrl: 'https://evil.invalid' } },
        '/client',
      ),
    ).toBe('/client/sessions?appointments=all&notification=legacy#appointment-history')
  })
  it('opens the matching chat', () => {
    expect(
      notificationTarget(
        { eventType: 'chat_message_new', context: { data: { threadId: 't1' } } },
        '/client',
      ),
    ).toBe('/client/chat/t1?notificationTarget=t1')
  })
})
