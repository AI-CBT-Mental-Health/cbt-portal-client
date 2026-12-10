import { describe, expect, it } from 'vitest'

import { connectionEligibility } from './connectionEligibility'

const now = Date.parse('2026-11-28T12:00:00Z')
const row = {
  counselorId: 't',
  status: 'declined',
  origin: 'client',
  createdAt: '2026-11-20T12:00:00Z',
  respondedAt: '2026-11-27T12:00:00Z',
}
describe('connection eligibility UI', () => {
  it.each(['approved', 'accepted'])('shows connected for %s', (status) =>
    expect(connectionEligibility([{ ...row, status }], 't', null, now).status).toBe('connected'),
  )
  it('uses actual assignment even without request history', () =>
    expect(connectionEligibility([], 't', 't', now).allowed).toBe(false))
  it('shows a supervisor suggestion as awaiting a decision', () =>
    expect(
      connectionEligibility([{ ...row, status: 'awaiting_client' }], 't', null, now).status,
    ).toBe('suggested'))
  it('blocks duplicate pending', () =>
    expect(connectionEligibility([{ ...row, status: 'pending' }], 't', null, now).allowed).toBe(
      false,
    ))
  it('enforces cooldown and allows retry at boundary', () => {
    expect(connectionEligibility([row], 't', null, now - 1).status).toBe('cooldown')
    expect(connectionEligibility([row], 't', null, now).allowed).toBe(true)
  })
  it('blocks after three declines and does not affect another counselor', () => {
    expect(connectionEligibility([row, row, row], 't', null, now).status).toBe('limited')
    expect(connectionEligibility([row, row, row], 'other', null, now).allowed).toBe(true)
  })
})
