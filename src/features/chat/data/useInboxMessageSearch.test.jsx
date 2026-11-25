import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { useInboxMessageSearch } from './useInboxMessageSearch'
import { apiFetch } from '@/core/http/httpClient'
import { pickSendStrategy, decryptIncomingMessage } from './useE2EChat'

vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/stores/authStore', () => ({ useAuthStore: (select) => select({ user: { id: 'me' } }) }))
vi.mock('./useE2EChat', () => ({ pickSendStrategy: vi.fn(), decryptIncomingMessage: vi.fn() }))
const threads = [{ id: 't1' }]

beforeEach(() => vi.clearAllMocks())
describe('historical inbox search', () => {
  it('reads older pages and passes cancellation signal', async () => {
    apiFetch
      .mockResolvedValueOnce({ messages: [{ body: 'mới' }], nextCursor: 'older' })
      .mockResolvedValueOnce({ messages: [{ body: 'em khó ngủ' }], nextCursor: null })
    const { result, unmount } = renderHook(() => useInboxMessageSearch(threads, 'khó ngủ'))
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.matches).toEqual({ t1: 'em khó ngủ' })
    expect(apiFetch.mock.calls[1][0]).toContain('cursor=older')
    const signal = apiFetch.mock.calls[0][1].signal
    unmount()
    expect(signal.aborted).toBe(true)
  })
  it('reports locked encrypted messages without matching ciphertext', async () => {
    apiFetch.mockResolvedValue({ messages: [{ ciphertext: 'secret', nonce: 'n' }] })
    pickSendStrategy.mockResolvedValue({ kind: 'locked' })
    decryptIncomingMessage.mockReturnValue(null)
    const { result } = renderHook(() => useInboxMessageSearch(threads, 'secret'))
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.locked).toBe(true)
    expect(result.current.matches).toEqual({})
  })
  it('surfaces request failures', async () => {
    apiFetch.mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useInboxMessageSearch(threads, 'ngủ'))
    await waitFor(() => expect(result.current.failed).toBe(true))
  })
})
