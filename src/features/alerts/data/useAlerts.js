import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Alerts data hooks — `GET /alerts` + `PATCH /alerts/:id` (triage).
 *
 * Đây là nguồn dữ liệu thật cho màn hình giám sát của người lâm sàng. Trước đây
 * `SupervisorThreadsPage` dựng 4 thread giả trong component, nghĩa là cảnh báo
 * khủng hoảng phát hiện trong chat (`POST /crisis/detect`) không có đường nào để
 * ai đó nhìn thấy — cờ đỏ bật lên rồi mất luôn.
 */

const RESOURCE = 'alerts'

/**
 * Danh sách cảnh báo.
 *
 * @param {{status?: string, severity?: string, clientId?: string, assignedToId?: string, limit?: number}} [filters]
 * @returns {import('@tanstack/react-query').UseQueryResult<{alerts: object[]}>}
 */
export function useAlerts(filters = {}) {
  const { status, severity, clientId, assignedToId, limit } = filters
  return useQuery({
    queryKey: [RESOURCE, { status, severity, clientId, assignedToId, limit }],
    queryFn: () =>
      apiFetch(RESOURCE, {
        params: {
          status,
          severity,
          clientId,
          assignedToId,
          limit,
        },
      }),
    staleTime: 15 * 1000,
  })
}

/**
 * Triage cảnh báo: acknowledge → resolved / dismissed.
 *
 * BE bắt buộc `resolutionNotes` khi đóng alert — đóng mà không ghi ai đã xử lý
 * thì mất dấu vết trách nhiệm trong hồ sơ điều trị.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useTriageAlert() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      /** @type {{id: string, status: 'pending'|'acknowledged'|'resolved'|'dismissed', resolutionNotes?: string, assignedToId?: string}} */ payload,
    ) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(payload.id)}`, {
        method: 'PATCH',
        body: {
          status: payload.status,
          resolutionNotes: payload.resolutionNotes,
          assignedToId: payload.assignedToId,
        },
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: [RESOURCE] })
      // Cảnh báo đóng ảnh hưởng số đếm trên mọi dashboard + danh sách client.
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      if (updated?.clientId) {
        queryClient.invalidateQueries({ queryKey: ['clients'] })
      }
    },
  })
}