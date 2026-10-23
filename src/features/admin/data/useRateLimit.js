/**
 * @file useRateLimit — React Query hooks cho Admin Rate Limit toggle.
 *
 *  - `useRateLimitConfig()`     GET  /admin/rate-limit/config
 *  - `useToggleRateLimit()`     PATCH /admin/rate-limit/toggle
 *
 * 3 key hiện tại: `general`, `auth`, `clinical`.
 *
 * @example
 *   const { data } = useRateLimitConfig()
 *   const mut = useToggleRateLimit()
 *   mut.mutate({ key: 'auth', enabled: true, reason: 'incident deploy' })
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

const RESOURCE = 'admin/rate-limit'

/**
 * @typedef {'general'|'auth'|'clinical'} RateLimitKey
 */

/**
 * @typedef {object} RateLimitLimiterState
 * @property {boolean} isDisabled
 * @property {string|null} disabledReason
 * @property {string|null} disabledBy
 * @property {number|null} expiresAt   — epoch ms
 * @property {number|null} updatedAt   — epoch ms
 */

/**
 * @typedef {object} RateLimitConfigResponse
 * @property {RateLimitLimiterState} general
 * @property {RateLimitLimiterState} auth
 * @property {RateLimitLimiterState} clinical
 */

/**
 * Lấy state hiện tại của cả 3 rate-limit.
 * Admin only. staleTime 15s — admin vào trang này ít hơn dashboard chính.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<RateLimitConfigResponse}
 */
export function useRateLimitConfig() {
  return useQuery({
    queryKey: [RESOURCE, 'config'],
    queryFn: () => apiFetch(`${RESOURCE}/config`),
    staleTime: 15 * 1000,
  })
}

/**
 * @typedef {object} ToggleRateLimitInput
 * @property {RateLimitKey} key
 * @property {boolean} enabled
 * @property {string} reason            — bắt buộc, >= 5 ký tự (BE validate)
 * @property {string} [expiresAt]       — ISO 8601, optional
 */

/**
 * Toggle 1 rate-limit on/off.
 * On success → invalidate `admin/rate-limit` query (FE + BE + Redis + DB
 * đã đồng bộ, nhưng staleTime 15s → re-fetch ngay để UI phản hồi).
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useToggleRateLimit() {
  const queryClient = useQueryClient()
  return useMutation({
    /** @param {ToggleRateLimitInput} payload */
    mutationFn: (payload) =>
      apiFetch(`${RESOURCE}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [RESOURCE] })
    },
  })
}
