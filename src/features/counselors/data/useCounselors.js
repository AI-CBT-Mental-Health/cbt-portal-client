import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Counselors data hooks.
 */

/** @typedef {{
 *   id: string, fullName: string, title: string, specialty: string[],
 *   rating: number, totalSessions: number, pricePerSession: number,
 *   avatar: string, experience: number, bio: string, approach: string,
 *   languages: string, certifications: string[], nextAvailable: string
 * }} Counselor */

const RESOURCE = 'counselors'

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{counselors: Counselor[]}>}
 */
export function useCounselors() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: 60 * 1000,
  })
}

/**
 * @param {string} id
 */
export function useCounselor(id) {
  return useQuery({
    queryKey: [RESOURCE, id],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      const found = (data.counselors || []).find((c) => c.id === id)
      if (!found) throw new Error('Không tìm thấy tham vấn viên')
      return found
    },
    enabled: !!id,
    staleTime: 60 * 1000,
  })
}