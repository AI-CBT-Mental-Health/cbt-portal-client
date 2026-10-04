import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Curricula data hooks.
 * - useCurricula: list all curricula
 * - useCurriculum: single by id
 */

const RESOURCE = 'curricula'

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{curricula: object[]}>}
 */
export function useCurricula() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * @param {string} id
 */
export function useCurriculum(id) {
  return useQuery({
    queryKey: [RESOURCE, id],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      const found = (data.curricula || []).find((c) => c.id === id)
      if (!found) throw new Error('Không tìm thấy giáo trình')
      return found
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * @param {string[]} ids - curriculum ids
 */
export function useCurriculaByIds(ids) {
  return useQuery({
    queryKey: [RESOURCE, 'byIds', ids],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      return (data.curricula || []).filter((c) => ids.includes(c.id))
    },
    enabled: ids?.length > 0,
    staleTime: 5 * 60 * 1000,
  })
}