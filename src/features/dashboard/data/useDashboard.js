import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Dashboard data hooks — 5 endpoint `GET /dashboard/*` của BE.
 *
 * Vì sao cần hook riêng thay vì đọc thẳng trong page: cả 5 route này đều
 * **đã tính sẵn** truy vấn tổng hợp phía server (đếm bệnh nhân theo severity,
 * gom phiên theo trạng thái...). Nếu FE tự tổng hợp lại từ các endpoint khác thì
 * mỗi dashboard có một con số khác nhau cho cùng một sự thật — số liệu trong
 * hồ sơ bệnh nhân là quyết định điều trị, không thể có 2 phiên bản.
 *
 * Khoá query gồm cả `role` để đổi tài khoản trong cùng 1 tab không còn dùng
 * nhầm cache của vai trò trước.
 */

const RESOURCE = 'dashboard'

/** Khoá query theo vai trò — tách riêng để không lẫn cache giữa 4 vai trò. */
function key(name) {
  return [RESOURCE, name]
}

/**
 * Dashboard bệnh nhân — `GET /dashboard/client`.
 *
 * BE tự lấy `clientId = req.user.id` nên không có tham số.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   profile: object|null,
 *   counselor: object|null,
 *   intake: { completedAt: string|null, formulation: object|null,
 *     immediateDanger?: boolean, riskLevel?: string }|null,
 *   counts: { moodLogs: number, pendingAlerts: number, activeEnrollments: number },
 *   safetyPlan: { completionPercent: number, updatedAt: string }|null,
 * }>}
 */
export function useClientDashboard() {
  return useQuery({
    queryKey: key('client'),
    queryFn: () => apiFetch(`${RESOURCE}/client`),
    staleTime: 30 * 1000,
  })
}

/**
 * Dashboard tham vấn viên — `GET /dashboard/therapist`.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   clients: object[],
 *   upcomingSessions: object[],
 *   pendingAlerts: object[],
 *   counts: { clients: number, pendingAlerts: number, upcomingSessions: number },
 * }>}
 */
export function useTherapistDashboard() {
  return useQuery({
    queryKey: key('therapist'),
    queryFn: () => apiFetch(`${RESOURCE}/therapist`),
    staleTime: 0,
    refetchInterval: 30000,
  })
}

/**
 * Dashboard giám sát — `GET /dashboard/supervisor`.
 *
 * @param {{from?: string, to?: string}} [range] — khoảng thời gian ISO
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   totals: { clients: number, counselors: number },
 *   alerts: { pending: number, highSeverity: number },
 *   sessions: { inRange: number, byStatus: Record<string, number> },
 *   clientSeverity: Record<string, number>,
 *   counselorsNeedingSupervision: number,
 * }>}
 */
export function useSupervisorDashboard(range = {}) {
  return useQuery({
    queryKey: [RESOURCE, 'supervisor', range],
    queryFn: () => apiFetch(`${RESOURCE}/supervisor`, { params: range }),
    staleTime: 60 * 1000,
  })
}

/**
 * Thống kê theo nhóm (cohort) — `GET /dashboard/cohorts`.
 *
 * Dùng cho admin/supervisor: phân bố mức độ trầm cảm toàn hệ thống + thống kê
 * quiz.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   clientSeverity: Record<string, number>,
 *   quiz: { total: number, completed: number, inProgress: number, averageScore: number },
 * }>}
 */
export function useCohortStats() {
  return useQuery({
    queryKey: key('cohorts'),
    queryFn: () => apiFetch(`${RESOURCE}/cohorts`),
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Thống kê nền tảng (marketing) — `GET /dashboard/stats`.
 *
 * Public, không cần đăng nhập — dùng ở trang chủ.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{stats: object[]}>}
 */
export function usePlatformStats() {
  return useQuery({
    queryKey: key('stats'),
    queryFn: () => apiFetch(`${RESOURCE}/stats`),
    staleTime: 10 * 60 * 1000,
  })
}
