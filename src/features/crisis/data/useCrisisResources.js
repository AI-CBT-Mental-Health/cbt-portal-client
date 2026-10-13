import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Crisis resources data hooks — đọc từ `GET /crisis/hotlines` của BE.
 *
 * BE đã map entity `CrisisResource` sang shape domain (dùng `toHotline`) nên
 * envelope trả về là `{ hotlines, note }`.
 */

const RESOURCE = 'crisis/hotlines'

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{hotlines: object[], note?: string}>}
 */
export function useCrisisResources() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: 60 * 60 * 1000, // 1h - rarely changes
  })
}

/**
 * Hotline theo vùng.
 *
 * Lọc phía BE (`?region=`) — BE tự luôn kèm các hotline "toàn quốc" (111, 115,
 * 1900 1533) bất kể client gõ có dấu hay không. Trước đây so sánh client-side
 * làm các số khẩn cấp biến mất khi lệch dấu.
 *
 * @param {string} region
 */
export function useHotlinesByRegion(region) {
  return useQuery({
    queryKey: [RESOURCE, 'region', region],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE, { params: { region } })
      return { hotlines: data.hotlines || [] }
    },
    enabled: !!region,
    staleTime: 60 * 60 * 1000,
  })
}
