import { describe, expect, it } from 'vitest'

import { clientDisplayName, formatDisplayIdentity } from './displayIdentity'

describe('client list identity', () => {
  it('shows nickname and unique code in client lists', () => {
    expect(
      clientDisplayName({
        nickname: 'Bông',
        displayName: 'Bông (@ABC)',
        uniqueCode: '@ABC',
        fullName: 'Tên thật',
      }),
    ).toBe('Bông (@ABC)')
  })
  it('keeps codes available for chat identities', () => {
    expect(formatDisplayIdentity('Bông', '@ABC')).toBe('Bông (@ABC)')
  })
})
