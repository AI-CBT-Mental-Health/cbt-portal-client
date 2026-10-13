import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Curriculum Templates data hook.
 * Pre-fill mẫu từ Brief CBT Provider Guide để therapist nhanh tạo curriculum.
 *
 * Đường dẫn BE là `/curricula/templates` (không phải `/curriculum-templates`).
 */

const RESOURCE = 'curricula/templates'

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{templates: object[]}>}
 */
export function useCurriculumTemplates() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: 60 * 60 * 1000, // 1 hour (rarely change)
  })
}
