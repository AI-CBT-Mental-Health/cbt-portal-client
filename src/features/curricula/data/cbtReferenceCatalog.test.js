import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { createElement } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { CBT_REFERENCE_CATALOG, CBT_CURRICULUM_TEMPLATES } from './cbtReferenceCatalog'
import { useCbtReference } from './useCbtReference'
import { useCloneCurriculum, useGlobalCurricula } from './useMyCurricula'

import { apiFetch } from '@/core/http/httpClient'
vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))

describe('Local CBT presets', () => {
  it('provides both manuals and complete eight-session outlines without requests', () => {
    apiFetch.mockClear()
    const { result } = renderHook(() => ({
      reference: useCbtReference(),
      library: useGlobalCurricula(),
    }))
    expect(result.current.reference.data).toBe(CBT_REFERENCE_CATALOG)
    expect(
      CBT_REFERENCE_CATALOG.modules.filter((item) => item.sourceId === 'provider-guide'),
    ).toHaveLength(18)
    expect(
      CBT_REFERENCE_CATALOG.modules.filter((item) => item.sourceId === 'therapist-guide'),
    ).toHaveLength(14)
    for (const program of result.current.library.data.curricula) {
      expect(program.sessions.map((session) => session.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
      expect(Object.isFrozen(program.sessions)).toBe(true)
    }
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('saves all eight sessions as a personal curriculum when copying a local template', async () => {
    apiFetch.mockResolvedValue({ id: 'personal-1' })
    const client = new QueryClient()
    const wrapper = ({ children }) => createElement(QueryClientProvider, { client }, children)
    const { result } = renderHook(() => useCloneCurriculum(), { wrapper })
    await result.current.mutateAsync(CBT_CURRICULUM_TEMPLATES[1])
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiFetch).toHaveBeenLastCalledWith(
      'curricula',
      expect.objectContaining({
        method: 'POST',
        body: expect.objectContaining({
          sessions: expect.arrayContaining([expect.objectContaining({ number: 8 })]),
          source: expect.stringContaining('brief-cbt-anxiety'),
        }),
      }),
    )
    expect(apiFetch.mock.lastCall[1].body.sessions).toHaveLength(8)
    expect(apiFetch.mock.lastCall[1].body.scope).toBeUndefined()
  })
})
