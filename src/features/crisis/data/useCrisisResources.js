import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Crisis resources data hooks.
 */

const RESOURCE = 'crisis-resources'

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<object>}
 */
export function useCrisisResources() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: 60 * 60 * 1000, // 1h - rarely changes
  })
}

/**
 * @param {string} region
 */
export function useHotlinesByRegion(region) {
  return useQuery({
    queryKey: [RESOURCE, 'region', region],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      const all = data.hotlines || []
      if (!region) return all
      return all.filter((h) => h.region === region || h.region === 'Toàn quốc')
    },
    enabled: !!region,
    staleTime: 60 * 60 * 1000,
  })
}