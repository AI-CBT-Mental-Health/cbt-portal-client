import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Schedule data hooks.
 */

const RESOURCE = 'schedule'

export function useSchedule() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: 30 * 1000,
  })
}

export function useRecurringRules() {
  return useQuery({
    queryKey: [RESOURCE, 'rules'],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      return data.recurringRules || []
    },
    staleTime: 60 * 60 * 1000,
  })
}