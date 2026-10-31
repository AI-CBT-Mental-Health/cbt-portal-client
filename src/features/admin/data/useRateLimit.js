/**
 * @file useRateLimit — React Query hooks cho Admin Rate Limit toggle.
 *
 *  - `useRateLimitConfig()`     GET  /admin/rate-limit/config
 *  - `useToggleRateLimit()`     PATCH /admin/rate-limit/toggle
 *
 * Key: `general`, `auth`, `clinical`, `chat`. Tất cả mặc định TẮT.
 *
 * @example
 *   const { data } = useRateLimitConfig()
 *   const mut = useToggleRateLimit()
 *   mut.mutate({ key: 'auth', enabled: true, reason: 'đang bị brute-force' })
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

const RESOURCE = 'admin/rate-limit'

/**
 * @typedef {'general'|'auth'|'clinical'|'chat'} RateLimitKey
 */

/**
 * Mọi limiter mặc định TẮT; `isEnabled=true` chỉ khi admin đã bật.
 *
 * @typedef {object} RateLimitLimiterState
 * @property {boolean} isEnabled
 * @property {string|null} reason
 * @property {string|null} changedBy
 * @property {number|null} expiresAt   — epoch ms, lúc tự tắt
 * @property {number|null} updatedAt   — epoch ms
 */

/**
 * @typedef {Record<RateLimitKey, RateLimitLimiterState>} RateLimitConfigResponse
 */

/**
 * Lấy state hiện tại của mọi rate-limit.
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
 * @property {boolean} enabled          — true = BẬT limiter
 * @property {string} reason            — bắt buộc, >= 5 ký tự (BE validate)
 * @property {string} [expiresAt]       — ISO 8601, chỉ khi bật: lúc tự tắt
 */

/**
 * Bật / tắt 1 rate-limit.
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
