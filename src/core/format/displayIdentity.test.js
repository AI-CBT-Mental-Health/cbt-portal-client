import { describe, expect, it } from 'vitest'

import { clientDisplayName, formatDisplayIdentity } from './displayIdentity'

describe('nickname outside chat', () => {
  it('shows nickname without code in client lists', () => {
    expect(
      clientDisplayName({
        nickname: 'Bông',
        displayName: 'Bông (@ABC)',
        uniqueCode: '@ABC',
        fullName: 'Tên thật',
      }),
    ).toBe('Bông')
  })
  it('keeps codes available for chat identities', () => {
    expect(formatDisplayIdentity('Bông', '@ABC')).toBe('Bông (@ABC)')
  })
})
