import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from '@/core/http/httpClient'
import { useAiManagementActions, useAiSubscriptions, useAiTopup } from './useAiManagement'

vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { wrapper, client }
}
beforeEach(() => vi.clearAllMocks())
describe('AI management actions', () => {
  it('creates a topup without automatically retrying a payment mutation', async () => {
    apiFetch.mockResolvedValue({ transaction_id: 'deposit-1', status: 'pending' })
    const { wrapper } = setup()
    const { result } = renderHook(() => useAiManagementActions(), { wrapper })
    await act(async () => {
      await result.current.topup.mutateAsync(100000)
    })
    expect(apiFetch).toHaveBeenCalledWith('ai/management/topup', {
      method: 'POST',
      body: { amount: 100000 },
    })
    await waitFor(() => expect(result.current.topup.data?.transaction_id).toBe('deposit-1'))
  })
  it('keeps failed topups visible without retrying', async () => {
    apiFetch.mockRejectedValue(new Error('Không tạo được yêu cầu'))
    const { wrapper } = setup()
    const { result } = renderHook(() => useAiManagementActions(), { wrapper })
    await act(async () => {
      await expect(result.current.topup.mutateAsync(100000)).rejects.toThrow()
    })
    await waitFor(() => expect(result.current.topup.isError).toBe(true))
    expect(apiFetch).toHaveBeenCalledTimes(1)
  })
  it('subscribes and unsubscribes encoded key identifiers', async () => {
    apiFetch.mockResolvedValue({ success: true })
    const { wrapper } = setup()
    const { result } = renderHook(() => useAiManagementActions(), { wrapper })
    const body = { provider_id: 'provider', model_id: 'model', alias: 'alias' }
    await act(async () => {
      await result.current.subscribe.mutateAsync({ keyId: 'a/b', ...body })
    })
    expect(apiFetch).toHaveBeenCalledWith('ai/management/keys/a%2Fb/subscriptions', {
      method: 'POST',
      body,
    })
    await act(async () => {
      await result.current.unsubscribe.mutateAsync({ keyId: 'a/b', subscriptionId: 's/1' })
    })
    expect(apiFetch).toHaveBeenCalledWith('ai/management/keys/a%2Fb/subscriptions/s%2F1', {
      method: 'DELETE',
    })
  })
  it('only fetches subscriptions after a key is selected', async () => {
    apiFetch.mockResolvedValue([])
    const { wrapper } = setup()
    const { result, rerender } = renderHook(({ id }) => useAiSubscriptions(id), {
      wrapper,
      initialProps: { id: '' },
    })
    expect(apiFetch).not.toHaveBeenCalled()
    rerender({ id: 'key-1' })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiFetch).toHaveBeenCalledWith('ai/management/keys/key-1/subscriptions')
  })
  it('refreshes management balance when a topup is paid', async () => {
    apiFetch.mockResolvedValue({ transaction_id: 'deposit-1', status: 'paid' })
    const { wrapper, client } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result } = renderHook(() => useAiTopup('deposit-1'), { wrapper })
    await waitFor(() => expect(result.current.data?.status).toBe('paid'))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['ai-management'] })
  })
})
