import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Handouts data hooks.
 */

const RESOURCE = 'handouts'

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{handouts: object[]}>}
 */
export function useHandouts() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: 5 * 60 * 1000,
  })
}

/**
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
  return useQuery({
    queryKey: [RESOURCE, 'category', category],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      return (data.handouts || []).filter((h) => h.category === category)
    },
    enabled: !!category,
    staleTime: 5 * 60 * 1000,
  })
}