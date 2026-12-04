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
  it('opens the updated exercise inside the client workspace', () => {
    expect(
      notificationTarget(
        {
          eventType: 'exercise_updated',
          context: {
            actionUrl: '/client/exercises?exerciseId=e1',
            data: { exerciseId: 'e1' },
          },
        },
        '/client',
      ),
    ).toContain('/client/exercises?exerciseId=e1')
  })
  it('falls back to the client exercise list when the updated exercise has no id', () => {
    expect(
      notificationTarget(
        { eventType: 'exercise_updated', context: { actionUrl: null, data: {} } },
        '/client',
      ),
    ).toContain('/client/exercises')
  })
  it('never links a cancelled exercise to the deleted item', () => {
    const target = notificationTarget(
      {
        eventType: 'exercise_cancelled',
        context: {
          actionUrl: '/client/exercises?exerciseId=e9',
          data: { exerciseId: 'e9' },
        },
      },
      '/client',
    )
    expect(target).toContain('/client/exercises')
    expect(target).not.toContain('exerciseId=e9')
  })
})
