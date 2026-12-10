import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  useCreatePersonalHandoutCopy,
  useHandout,
  useHandoutCatalogUpdate,
  useHandouts,
} from './useHandouts'

import { apiFetch } from '@/core/http/httpClient'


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

const API_ROW = {
  id: 'h1',
  title: 'Bản ghi suy nghĩ',
  category: 'cognitive',
  source: 'VA MIRECC',
  scope: 'global',
  version: 2,
  fields: JSON.stringify({
    fields: [
      { id: 'situation', label: 'Tình huống', type: 'textarea' },
      { id: 'thought', label: 'Suy nghĩ', type: 'textarea' },
    ],
    layout: {
      type: 'table',
      tables: [
        {
          id: 'table-1',
          title: 'Bản ghi',
          columns: [
            { id: 'situation', label: 'Tình huống' },
            { id: 'thought', label: 'Suy nghĩ' },
          ],
          rows: [],
        },
      ],
    },
  }),
}

beforeEach(() => vi.clearAllMocks())

describe('useHandouts', () => {
  it('keeps layout metadata and legacy columns from the API payload', async () => {
    apiFetch.mockResolvedValue({ handouts: [API_ROW] })
    const { wrapper } = setup()
    const { result } = renderHook(() => useHandouts(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const handout = result.current.data.handouts[0]
    expect(handout.source).toBe('VA MIRECC')
    expect(handout.scope).toBe('global')
    expect(handout.version).toBe(2)
    expect(handout.fields).toHaveLength(2)
    expect(handout.layout.tables[0].columns[0].id).toBe('situation')
    expect(result.current.data.total).toBe(1)
  })

  it('surfaces a loading state instead of falling back to static handouts', () => {
    apiFetch.mockReturnValue(new Promise(() => {}))
    const { wrapper } = setup()
    const { result } = renderHook(() => useHandouts(), { wrapper })

    expect(result.current.isLoading).toBe(true)
    expect(result.current.data).toBeUndefined()
  })

  it('returns an explicit error without silently using static handouts', async () => {
    apiFetch.mockRejectedValue(new Error('mất kết nối'))
    const { wrapper } = setup()
    const { result } = renderHook(() => useHandouts(), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBeTruthy()
    expect(result.current.data).toBeUndefined()
  })

  it('returns an empty catalog when the API has no handouts', async () => {
    apiFetch.mockResolvedValue({ handouts: [] })
    const { wrapper } = setup()
    const { result } = renderHook(() => useHandouts(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual({ handouts: [], total: 0 })
  })

  it('paginates the normalized list', async () => {
    const rows = Array.from({ length: 5 }, (_, index) => ({ ...API_ROW, id: `h${index}` }))
    apiFetch.mockResolvedValue({ handouts: rows })
    const { wrapper } = setup()
    const { result } = renderHook(() => useHandouts(2, 2), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data.handouts.map((h) => h.id)).toEqual(['h2', 'h3'])
    expect(result.current.data.total).toBe(5)
  })
})

describe('useHandout', () => {
  it('finds one handout by id', async () => {
    apiFetch.mockResolvedValue({ handouts: [API_ROW] })
    const { wrapper } = setup()
    const { result } = renderHook(() => useHandout('h1'), { wrapper })

    await waitFor(() => expect(result.current.data?.id).toBe('h1'))
    expect(result.current.error).toBeNull()
  })

  it('reports not-found after loading finished', async () => {
    apiFetch.mockResolvedValue({ handouts: [API_ROW] })
    const { wrapper } = setup()
    const { result } = renderHook(() => useHandout('missing'), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.error?.message).toBe('Không tìm thấy bài tập')
  })
})

describe('useCreatePersonalHandoutCopy', () => {
  it('POSTs the personal copy and invalidates the catalog', async () => {
    apiFetch.mockResolvedValue({ handout: { id: 'copy-1' } })
    const { wrapper, client } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result } = renderHook(() => useCreatePersonalHandoutCopy(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        title: 'Bản ghi (bản cá nhân)',
        category: 'cognitive',
        description: 'Mô tả đã sửa',
        fields: [{ id: 'situation', label: 'Tình huống', type: 'textarea' }],
        layout: { type: 'table', tables: [] },
      })
    })

    expect(apiFetch).toHaveBeenCalledWith('/handout-catalog', {
      method: 'POST',
      body: expect.objectContaining({
        title: 'Bản ghi (bản cá nhân)',
        category: 'cognitive',
        description: 'Mô tả đã sửa',
        layout: { type: 'table', tables: [] },
      }),
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['handout-catalog'] })
  })
})

describe('useHandoutCatalogUpdate', () => {
  it('PUTs the edited title, description and layout then invalidates', async () => {
    apiFetch.mockResolvedValue({ handout: { id: 'h1' } })
    const { wrapper, client } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result } = renderHook(() => useHandoutCatalogUpdate(), { wrapper })

    const layout = { type: 'table', tables: [] }
    await act(async () => {
      await result.current.mutateAsync({
        id: 'h1',
        title: 'Tiêu đề mới',
        description: 'Mô tả mới',
        layout,
      })
    })

    expect(apiFetch).toHaveBeenCalledWith('/handout-catalog/h1', {
      method: 'PUT',
      body: { title: 'Tiêu đề mới', description: 'Mô tả mới', layout },
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['handout-catalog'] })
  })

  it('encodes the handout id in the path', async () => {
    apiFetch.mockResolvedValue({ handout: { id: 'a/b' } })
    const { wrapper } = setup()
    const { result } = renderHook(() => useHandoutCatalogUpdate(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({ id: 'a/b', title: 'X' })
    })

    expect(apiFetch.mock.calls[0][0]).toBe('/handout-catalog/a%2Fb')
  })
})
