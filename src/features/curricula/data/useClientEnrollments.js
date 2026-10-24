import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useClientEnrollments — danh sách enrollment của client hiện tại.
 *
 * Endpoint: `GET /api/v1/curricula/enrollments/client/:clientId`
 * (treatment.routes.ts:340)
 *
 * Trả về enrollment kèm tham chiếu curriculumId — ClientCurriculumPage dùng
 * để hiển thị chương trình giảng dạy counselor vừa giao + tiến độ.
 *
 * @param {string} clientId
 */
export function useClientEnrollments(clientId) {
  return useQuery({
    queryKey: ['enrollments', 'client', clientId],
    queryFn: async () => {
      if (!clientId) return { enrollments: [] }
      const data = await apiFetch(
        `/curricula/enrollments/client/${encodeURIComponent(clientId)}`,
      )
      return /** @type {{enrollments: object[]}} */ (data) ?? { enrollments: [] }
    },
    enabled: !!clientId,
    staleTime: 30_000,
    // Auto-refetch mỗi 20s để nhận chương trình giảng dạy counselor vừa giao qua chat.
    // (REST polling nhẹ, không qua WS vì enrollment chỉ thay đổi khi counselor
    //  giao — tần suất thấp.)
    refetchInterval: 20_000,
  })
}