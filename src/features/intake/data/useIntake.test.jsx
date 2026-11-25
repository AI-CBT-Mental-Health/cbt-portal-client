import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useSubmitIntake } from './useIntake'

import { useScorePhq9 } from '@/features/clinical/data/useClinical'

vi.mock('@/stores/authStore', () => ({
  getCurrentUser: () => ({ id: 'client-1', role: 'client' }),
}))

vi.mock('@/core/http/httpClient', () => ({
  apiFetch: vi.fn().mockResolvedValue({ intake: { phq9Score: 3 } }),
}))

describe('intake recommendation refresh', () => {
  it.each([
    ['intake', useSubmitIntake],
    ['PHQ-9', useScorePhq9],
  ])('removes old AI recommendations after retaking %s', async (_name, useSubmit) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const key = ['counselors', 'ai-recommendations', 'client-1']
    client.setQueryData(key, { status: 'ready', counselors: [{ id: 'old-match' }] })
    const wrapper = ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => useSubmit(), { wrapper })
    await act(() => result.current.mutateAsync({ answers: { q1: 0 } }))
    await waitFor(() => expect(client.getQueryState(key)).toBeUndefined())
    client.clear()
  })
})
