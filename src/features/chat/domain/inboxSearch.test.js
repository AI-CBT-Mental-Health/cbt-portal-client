import { describe, expect, it } from 'vitest'

import { matchInboxIdentity, matchInboxMessages } from './inboxSearch'

const thread = { id: 't1', kind: 'care', counselorName: 'Cô Linh (@co-linh-2m8q)' }

describe('inbox search', () => {
  it('separates nickname matches from identity code matches', () => {
    expect(matchInboxIdentity(thread, 'client', 'CÔ LINH')).toEqual(['nickname'])
    expect(matchInboxIdentity(thread, 'client', '@co-linh')).toEqual(['id'])
    expect(matchInboxIdentity(thread, 'client', '2m8q')).toEqual(['id'])
    expect(matchInboxIdentity(thread, 'client', 'không khớp')).toEqual([])
  })

  it('searches supervisor and client identities from the correct viewpoint', () => {
    expect(
      matchInboxIdentity(
        { kind: 'supervision', supervisorName: 'Mây (@may-123)' },
        'client',
        'Mây',
      ),
    ).toEqual(['nickname'])
    expect(matchInboxIdentity({ clientName: 'Nắng (@nang-456)' }, 'counselor', '456')).toEqual([
      'id',
    ])
  })

  it('finds therapist inbox clients by explicit unique code or alias code', () => {
    expect(
      matchInboxIdentity(
        { clientName: 'Bông', clientUniqueCode: '@bong-123' },
        'counselor',
        '@bong-123',
      ),
    ).toEqual(['id'])
    expect(
      matchInboxIdentity({ clientAlias: 'Bông (@bong-123)' }, 'counselor', '@bong-123'),
    ).toEqual(['id'])
  })

  it('matches old messages rather than only the latest preview', () => {
    const messages = [
      { id: 'old', body: 'Hôm trước em khó ngủ' },
      { id: 'new', body: 'Cảm ơn cô' },
    ]
    expect(matchInboxMessages(messages, 'KHÓ NGỦ').map((m) => m.id)).toEqual(['old'])
    expect(matchInboxMessages([{ id: 'encrypted', body: null }], 'ngủ')).toEqual([])
    expect(matchInboxMessages(messages, '   ')).toEqual([])
  })
})
