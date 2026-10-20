import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useAdminUser — hooks cho trang Admin User Detail (Phase 5).
 *
 *  - `useAdminUser(id)`            GET  /admin/users/:id
 *  - `useUpdateUser()`             PATCH /admin/users/:id
 *  - `useUserAuditLog(id)`         GET  /admin/users/:id/audit
 *
 * Phân quyền được BE enforce qua `roleGuard('admin', 'supervisor')` và
 * `canAccessUser` (chỉ admin thấy tất cả, supervisor giới hạn caseload).
 * FE chỉ kiểm tra UI state — nếu vượt quyền BE trả 403 và toast báo message.
 */

const RESOURCE = 'admin/users'

/**
 * @typedef {object} UserDetail
 * @property {object} user
 * @property {string} user.id
 * @property {string} user.email
 * @property {string} user.fullName
 * @property {string} user.role
 * @property {string} user.status
 * @property {string|null} user.phone
 * @property {string|null} user.avatar
 * @property {string|null} user.imagePublicId
 * @property {string|null} user.joinedAt
 * @property {string|null} user.lastLoginAt
 * @property {number} user.failedLoginAttempts
 * @property {object|null} profile — role-specific profile (Client/Counselor/...)
 * @property {number} auditCount
 */

/**
 * Lấy chi tiết 1 user (gồm profile + auditCount).
 *
 * @param {string} id
 * @returns {import('@tanstack/react-query').UseQueryResult<UserDetail>}
 */
export function useAdminUser(id) {
  return useQuery({
    queryKey: [RESOURCE, id],
    enabled: Boolean(id),
    queryFn: () => apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`),
    staleTime: 30 * 1000,
  })
}

/**
 * PATCH /admin/users/:id — cập nhật fullName/email/phone/role/status/avatar.
 * Mutation nhận `{ id, patch }` và trả về `{ user, changed, changes }`.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, patch }) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: patch,
      }),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: [RESOURCE, vars.id] })
      // Invalidate list để list page thấy fullName/role/status mới
      queryClient.invalidateQueries({ queryKey: [RESOURCE] })
    },
  })
}

/**
 * Lấy audit log của 1 user (filter theo actorId).
 *
 * @param {string} id
 * @param {{ limit?: number }} [options]
 * @returns {import('@tanstack/react-query').UseQueryResult<{auditLogs: object[], count: number}>}
 */
export function useUserAuditLog(id, { limit = 100 } = {}) {
  return useQuery({
    queryKey: [RESOURCE, id, 'audit', limit],
    enabled: Boolean(id),
    queryFn: () =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}/audit`, {
        params: { limit },
      }),
    staleTime: 30 * 1000,
  })
}