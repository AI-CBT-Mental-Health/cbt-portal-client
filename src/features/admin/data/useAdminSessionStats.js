import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useAdminSessionStats — hook fetch `GET /api/v1/admin/sessions/stats`.
 *
 * Truoc day `AdminSessionsPage` chi co 6 phien ghi cung trong component nen
 * admin khong the theo doi hoat dong that cua phong kham. Hook nay lay KPI
 * 30 ngay gan nhat + 100 phien moi nhat, kem cac filter client/counselor/
 * trang thai/thoi gian.
 *
 * Response shape (BE):
 *   {
 *     kpis: { totalMonth, completed, completionRatePct, phq9ImprovementPct },
 *     sessions: Array<{
 *       id, scheduledAt, clientName, counselorName,
 *       courseId, courseTitle, sessionNumber, type, status
 *     }>
 *   }
 */
const RESOURCE = 'admin/sessions/stats'

/**
 * @param {object} [filters]
 * @param {'scheduled'|'proposed'|'completed'|'cancelled'|'no-show'} [filters.status]
 * @param {string} [filters.counselorId]
 * @param {string} [filters.clientId]
 * @param {string} [filters.from] — ISO date string.
 * @param {string} [filters.to] — ISO date string.
 */
export function useAdminSessionStats(filters = {}) {
  const {
    status,
    counselorId,
    clientId,
    from,
    to,
    search,
    courseTitle,
    page = 1,
    limit = 50,
  } = filters
  return useQuery({
    // Gom filter vao queryKey de cache phan biet theo tung to hop loc.
    queryKey: [
      RESOURCE,
      { status, counselorId, clientId, from, to, search, courseTitle, page, limit },
    ],
    queryFn: () => {
      const params = { page, limit }
      if (search) params.search = search
      if (courseTitle) params.courseTitle = courseTitle
      if (status) params.status = status
      if (counselorId) params.counselorId = counselorId
      if (clientId) params.clientId = clientId
      if (from) params.from = from
      if (to) params.to = to
      return apiFetch(RESOURCE, { params })
    },
    // 60s: trang sessions chi doc, can du lieu gan dung thoi gian thuc.
    staleTime: 60 * 1000,
  })
}

/**
 * Hook rieng chi lay list sessions (khong can KPI).
 * Hien tai cung dung cung endpoint nen goi lai `useAdminSessionStats`.
 *
 * @param {object} [filters] — giong `useAdminSessionStats`.
 */
export function useAdminSessions(filters = {}) {
  return useAdminSessionStats(filters)
}
