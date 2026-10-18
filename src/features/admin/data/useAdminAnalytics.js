import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useAdminAnalytics — admin reports analytics duy nhất 1 endpoint.
 *
 * Endpoint backend: `GET /admin/reports/analytics` (route mới ở
 * `api-cbt-portal-client/src/modules/admin/presentation/adminReports.routes.ts`).
 *
 * Endpoint tổng hợp:
 *  - `kpis`                : { totalUsers, growthPct6m, crisisAlerts30d, phq9ImprovementAvg }
 *  - `growth6m`            : Array<{ month: string, value: number }>  (đủ 6 tháng)
 *  - `phq9Distribution`    : Array<{ bucket, count, percent }> (5 band chuẩn PHQ-9)
 *  - `curriculumCompletion`: Array<{ curriculumId, curriculumName, enrolled, completed, rate }>
 *
 * Trang `AdminReportsPage` đọc `data` và xử lý empty case (mỗi section có thể
 * là mảng rỗng) — KHÔNG cần fallback mock phía FE.
 *
 * Quyền truy cập: `admin` hoặc `supervisor` (route được guard). Component
 * `AdminReportsPage` đã đặt trong layout admin, nên an toàn.
 */

const RESOURCE = 'admin/reports/analytics'

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   kpis: {
 *     totalUsers: number,
 *     growthPct6m: number,
 *     crisisAlerts30d: number,
 *     phq9ImprovementAvg: number,
 *   },
 *   growth6m: Array<{ month: string, value: number }>,
 *   phq9Distribution: Array<{ bucket: string, count: number, percent: number }>,
 *   curriculumCompletion: Array<{
 *     curriculumId: string,
 *     curriculumName: string,
 *     enrolled: number,
 *     completed: number,
 *     rate: number,
 *   }>,
 * }>}
 */
export function useAdminAnalytics() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    // 60s: thống kê trên dashboard, không cần realtime; cache chung giữa tab.
    staleTime: 60 * 1000,
  })
}
