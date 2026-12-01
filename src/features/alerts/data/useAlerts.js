import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'

import { apiFetch } from '@/core/http/httpClient'
import { flattenInfinitePages, useInfiniteList } from '@/features/list-view/data/useInfiniteList'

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
 * Danh sách cảnh báo — cursor pagination.
 *
 * BE trả `{ alerts, nextCursor }`. Dùng `useInfiniteQuery` để nối trang khi
 * người dùng cuộn tới đáy (ScrollView gọi `fetchNextPage` qua sentinel).
 *
 * Trả về shape phẳng (`alerts`) cho tiện — `data` của query là
 * `InfiniteData` (`{ pages, pageParams }`), nên các page cũ dùng
 * `data?.alerts` phải chuyển sang `alerts`.
 *
 * `scope: 'clinical'` bỏ các alert chỉ là bản sao thông báo của luồng yêu cầu
 * kết nối — hàng đợi triage dùng scope này để không hiện trùng việc đã có ở
 * trang duyệt yêu cầu.
 *
 * @param {{status?: string, severity?: string, clientId?: string,
 *   assignedToId?: string, scope?: 'all'|'clinical', limit?: number}} [filters]
 */
export function useAlerts(filters = {}) {
  const { status, severity, clientId, assignedToId, scope, limit, search } = filters
  const query = useInfiniteList({
    resource: RESOURCE,
    params: { status, severity, clientId, assignedToId, scope, search },
    limit: limit ?? 50,
    queryKey: ['infinite', RESOURCE, { status, severity, clientId, assignedToId, scope, search }],
  })

  const alerts = useMemo(
    () => flattenInfinitePages(query.data?.pages, 'alerts'),
    [query.data?.pages],
  )

  return { ...query, alerts }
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
      queryClient.invalidateQueries({ queryKey: ['infinite', RESOURCE] })
      // Số đếm trên dashboard / tab đã đóng → phải refetch stats.
      queryClient.invalidateQueries({ queryKey: [RESOURCE, 'stats'] })
      // Cảnh báo đóng ảnh hưởng số đếm trên mọi dashboard + danh sách client.
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      if (updated?.clientId) {
        queryClient.invalidateQueries({ queryKey: ['clients'] })
        queryClient.invalidateQueries({ queryKey: ['infinite', 'clients'] })
      }
    },
  })
}

/**
 * Thống kê cảnh báo theo trạng thái / mức độ — `GET /alerts/stats/triage`.
 *
 * Bắt buộc dùng endpoint này thay vì đếm client-side: danh sách đã phân
 * trang cursor nên `alerts.length` chỉ phản ánh các trang đã tải, không phải
 * tổng thật.
 *
 * `scope` phải khớp scope của danh sách đang hiển thị, nếu không tab sẽ ghi
 * "3 chờ xử lý" nhưng mở ra chỉ có 1 dòng.
 *
 * @param {{scope?: 'all'|'clinical'}} [options]
 */
export function useAlertStats({ scope = 'all' } = {}) {
  return useQuery({
    queryKey: [RESOURCE, 'stats', { scope }],
    queryFn: async () => {
      const data = await apiFetch(`${RESOURCE}/stats/triage`, { params: { scope } })
      return {
        byStatus: data?.byStatus ?? {},
        bySeverity: data?.bySeverity ?? {},
      }
    },
    staleTime: 15 * 1000,
  })
}
