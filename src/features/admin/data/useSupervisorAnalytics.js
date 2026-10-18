import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useSupervisorAnalytics — supervisor reports analytics duy nhất 1 endpoint.
 *
 * Endpoint backend: `GET /admin/reports/analytics` (route mở rộng ở
 * `api-cbt-portal-client/src/modules/admin/presentation/adminReports.routes.ts`).
 * Endpoint được mở rộng thêm các field supervisor-specific (xem contract dưới).
 *
 * Endpoint tổng hợp:
 *  - `kpis`                : supervisor-only fields
 *                            + `totalSessions30d`, `avgSessionDurationMin`,
 *                              `homeworkCompletionPct`, `phq9ImprovementPct`.
 *                            Admin giữ nguyên 4 field cũ để không break.
 *  - `weeklySessions`      : Array<{ day, label, value }>  (đủ 7 ngày T2-CN)
 *  - `phq9Distribution`    : Array<{ bucket, count, percent }> (5 band chuẩn)
 *  - `curriculumCompletion`: Array<{ curriculumId, curriculumName, enrolled,
 *                            completed, rate, avgImprovement }>
 *
 * Trang `SupervisorReportsPage` đọc `data` và xử lý empty case — KHÔNG cần
 * fallback mock phía FE.
 *
 * Quyền truy cập: `admin` hoặc `supervisor` (route được guard).
 */

const RESOURCE = 'admin/reports/analytics'

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   kpis: {
 *     totalUsers: number,
 *     growthPct6m: number,
 *     crisisAlerts30d: number,
 *     phq9ImprovementAvg: number,
 *     totalSessions30d: number,
 *     avgSessionDurationMin: number,
 *     homeworkCompletionPct: number,
 *     phq9ImprovementPct: number,
 *   },
 *   weeklySessions: Array<{ day: string, label: string, value: number }>,
 *   phq9Distribution: Array<{ bucket: string, count: number, percent: number }>,
 *   curriculumCompletion: Array<{
 *     curriculumId: string,
 *     curriculumName: string,
 *     enrolled: number,
 *     completed: number,
 *     rate: number,
 *     avgImprovement: number,
 *   }>,
 * }>}
 */
export function useSupervisorAnalytics() {
  return useQuery({
    queryKey: [RESOURCE, 'supervisor'],
    // Vẫn hit cùng endpoint — BE payload giờ đã chứa field supervisor.
    // Tách key để Supervisor và Admin không share cache khi contract
    // tiếp tục tách (vd: future-scope có thể filter theo supervisor scope).
    queryFn: () => apiFetch(RESOURCE),
    // 60s: thống kê trên dashboard, không cần realtime.
    staleTime: 60 * 1000,
  })
}