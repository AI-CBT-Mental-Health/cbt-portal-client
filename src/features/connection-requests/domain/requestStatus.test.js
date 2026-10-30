import { describe, expect, it } from 'vitest'

import { sortRequests, summarizeRequests } from './requestStatus'

const req = (id, status, createdAt = '2026-01-01') => ({ id, status, createdAt })

describe('sortRequests', () => {
  it('đặt yêu cầu cần client xác nhận lên đầu, đã đóng xuống cuối', () => {
    const sorted = sortRequests([
      req('a', 'declined'),
      req('b', 'accepted'),
      req('c', 'awaiting_client'),
      req('d', 'pending'),
    ])
    expect(sorted.map((r) => r.id)).toEqual(['c', 'd', 'b', 'a'])
  })

  it('cùng trạng thái thì mới nhất trước và không mutate input', () => {
    const input = [req('old', 'pending', '2026-01-01'), req('new', 'pending', '2026-02-01')]
    const sorted = sortRequests(input)
    expect(sorted.map((r) => r.id)).toEqual(['new', 'old'])
    expect(input.map((r) => r.id)).toEqual(['old', 'new'])
  })
})

describe('summarizeRequests', () => {
  it('đếm theo nhóm', () => {
    expect(
      summarizeRequests([
        req('1', 'awaiting_client'),
        req('2', 'approved'),
        req('3', 'accepted'),
        req('4', 'cancelled'),
        req('5', 'terminated'),
        req('6', 'pending'),
      ]),
    ).toEqual({ awaiting: 1, active: 2, closed: 2 })
  })
})
