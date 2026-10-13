import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Handouts data hooks — đọc/ghi `/handouts` (bảng `handout_definitions`).
 */

const RESOURCE = 'handouts'

/** @returns {import('@tanstack/react-query').UseQueryResult<{handouts: object[]}>} */
export function useHandouts() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 1 handout theo id.
 *
 * @param {string} id
 */
export function useHandout(id) {
  return useQuery({
    queryKey: [RESOURCE, id],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      const found = (data.handouts || []).find((h) => h.id === id)
      if (!found) throw new Error('Không tìm thấy handout')
      return found
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * @param {string} category
 */
export function useHandoutsByCategory(category) {
  const { data, ...rest } = useHandouts()
  return {
    ...rest,
    data: (data?.handouts || []).filter((h) => h.category === category),
  }
}

export function useCreateHandout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {object} */ body) =>
      apiFetch(RESOURCE, { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

export function useUpdateHandout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{id: string}} */ { id, ...body }) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`, { method: 'PUT', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

export function useDeleteHandout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{id: string}} */ { id }) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}