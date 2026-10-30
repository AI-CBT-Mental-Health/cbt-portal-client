import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useCreateSupervisionThread } from './useChatSocket'

const apiFetch = vi.fn()

vi.mock('@/core/http/httpClient', () => ({
  apiFetch: (...args) => apiFetch(...args),
}))

function wrapper({ children }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('useCreateSupervisionThread', () => {
  beforeEach(() => {
    apiFetch.mockReset().mockResolvedValue({ thread: { id: 't-1' } })
  })

  it('client gọi không tham số vẫn gửi body là object rỗng (BE bắt buộc có body)', async () => {
    const { result } = renderHook(() => useCreateSupervisionThread(), { wrapper })

    let thread
    await act(async () => {
      thread = await result.current.mutateAsync()
    })

    expect(apiFetch).toHaveBeenCalledWith('/chat/threads/supervision', {
      method: 'POST',
      body: {},
    })
    expect(thread).toEqual({ id: 't-1' })
  })

  it('supervisor truyền clientId thì gửi nguyên clientId', async () => {
    const { result } = renderHook(() => useCreateSupervisionThread(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({ clientId: 'c-9' })
    })

    expect(apiFetch).toHaveBeenCalledWith('/chat/threads/supervision', {
      method: 'POST',
      body: { clientId: 'c-9' },
    })
  })
})
