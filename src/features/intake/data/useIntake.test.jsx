import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useSubmitIntake } from './useIntake'

const apiFetch = vi.fn()

vi.mock('@/core/http/httpClient', () => ({
  apiFetch: (...args) => apiFetch(...args),
}))

function makeClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } })
}

beforeEach(() => {
  apiFetch.mockReset()
  apiFetch.mockResolvedValue({ intake: { id: 'i1' } })
})

describe('useSubmitIntake — contract 5P', () => {
  it('POST /intake với narrative + consent + safetyAnswer, không gửi answers', async () => {
    const client = makeClient()
    const { result } = renderHook(() => useSubmitIntake(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    })

    await act(() =>
      result.current.mutateAsync({
        intakeText: 'Mình mệt mỏi lâu rồi.',
        consent: true,
        safetyAnswer: 'no',
      }),
    )

    expect(apiFetch).toHaveBeenCalledWith('/intake', {
      method: 'POST',
      body: {
        intakeText: 'Mình mệt mỏi lâu rồi.',
        consent: true,
        safetyAnswer: 'no',
      },
    })
    const body = apiFetch.mock.calls[0][1].body
    expect(body).not.toHaveProperty('answers')
    expect(body).not.toHaveProperty('phq9Score')
    client.clear()
  })

  it('thay safetyAnswer thiếu bằng "no" để không bị 422', async () => {
    const client = makeClient()
    const { result } = renderHook(() => useSubmitIntake(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    })

    await act(() => result.current.mutateAsync({ intakeText: 'abc', consent: true }))

    expect(apiFetch.mock.calls[0][1].body.safetyAnswer).toBe('no')
    client.clear()
  })

  it('trả về formulation từ server để hiển thị bản nháp 5P', async () => {
    const formulation = {
      presentingProblems: ['mất ngủ'],
      predisposingFactors: [],
      precipitatingFactors: [],
      perpetuatingFactors: [],
      protectiveFactors: [],
      cbtHypothesis: null,
      riskAssessment: { level: 'low', rationale: 'Không thấy nguy hiểm', immediateDanger: false },
      suggestedSpecialties: ['Lo âu'],
      suggestedPopulations: [],
      severity: 'mild',
      missingInformation: [],
    }
    apiFetch.mockResolvedValue({ intake: { id: 'i1', formulation } })

    const client = makeClient()
    const { result } = renderHook(() => useSubmitIntake(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    })

    let response
    await act(async () => {
      response = await result.current.mutateAsync({
        intakeText: 'Mình mệt mỏi lâu rồi.',
        consent: true,
        safetyAnswer: 'no',
      })
    })

    expect(response.intake.formulation).toEqual(formulation)
    client.clear()
  })

  it('làm mới gợi ý chuyên gia sau khi nộp lại', async () => {
    const client = makeClient()
    const key = ['counselors', 'ai-recommendations', 'client-1']
    client.setQueryData(key, { status: 'ready', counselors: [{ id: 'old-match' }] })

    const { result } = renderHook(() => useSubmitIntake(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    })

    await act(() =>
      result.current.mutateAsync({
        intakeText: 'Mình mệt mỏi lâu rồi.',
        consent: true,
        safetyAnswer: 'no',
      }),
    )

    // Gợi ý cũ phải bị đánh dấu stale để lần đọc kế tiếp refetch từ server.
    await waitFor(() => expect(client.getQueryState(key)?.isInvalidated).toBe(true))
    client.clear()
  })

  it('không ghi narrative hay formulation vào sessionStorage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const client = makeClient()
    const { result } = renderHook(() => useSubmitIntake(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    })

    await act(() =>
      result.current.mutateAsync({
        intakeText: 'Mình mệt mỏi lâu rồi.',
        consent: true,
        safetyAnswer: 'no',
      }),
    )

    expect(setItem).not.toHaveBeenCalled()
    setItem.mockRestore()
    client.clear()
  })
})
