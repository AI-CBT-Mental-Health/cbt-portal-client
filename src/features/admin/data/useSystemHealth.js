/**
 * @file useSystemHealth — React Query hook cho trang Monitoring.
 *
 * Gom 3 endpoint public thành 1 query để chỉ có 1 loading state:
 *   - GET /health/ready  — database + redis  (bắt buộc, lỗi → query fail)
 *   - GET /health/redis  — redis latency     (best-effort)
 *   - GET /health        — heart-beat        (best-effort)
 *
 * `refetchInterval` 30s thay cho `setInterval` thủ công — react-query tự
 * quản lý vòng poll, huỷ khi tab ẩn, và không setState trong effect.
 */
import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

const RESOURCE = 'health'

/**
 * @typedef {object} SystemHealth
 * @property {object|null} ready   — { status, database, redis }
 * @property {object|null} redis   — { status, redis, latencyMs }
 * @property {object|null} beat    — { status, timestamp }
 */

/**
 * Đọc trạng thái sức khoẻ hệ thống — auto refresh mỗi 30 giây.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<SystemHealth>}
 */
export function useSystemHealth() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: async () => {
      const [ready, redis, beat] = await Promise.all([
        apiFetch(`${RESOURCE}/ready`),
        apiFetch(`${RESOURCE}/redis`).catch(() => null),
        apiFetch(RESOURCE).catch(() => null),
      ])
      return { ready, redis, beat }
    },
    refetchInterval: 30 * 1000,
    staleTime: 10 * 1000,
  })
}