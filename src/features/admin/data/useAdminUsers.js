import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useAdminUsers — hook fetch danh sách users từ `GET /api/v1/admin/users`.
 *
 * Chỉ admin + supervisor có thể gọi endpoint (BE tự đảm bảo qua
 * `roleGuard('admin', 'supervisor')`).  Trang `AdminUsersPage` dùng hook
 * này thay cho mock data 7 user cứng trước đây.
 *
 * Response shape (BE):
 *   { users: Array<{
 *     id, email, fullName, role, status, createdAt,
 *     phq9Score?, severity?, hardBlock?, assignedCounselorId?
 *   }> }
 */
const RESOURCE = 'admin/users'

/**
 * @param {object} [filters]
 * @param {'client'|'therapist'|'supervisor'|'admin'} [filters.role]
 * @param {string} [filters.search] — LIKE fullName/email, server-side filter.
 */
export function useAdminUsers(filters = {}) {
  const { role, search } = filters
  return useQuery({
    queryKey: [RESOURCE, role ?? null, search ?? null],
    queryFn: async () => {
      const params = {}
      if (role) params.role = role
      if (search) params.search = search
      return apiFetch(RESOURCE, { params })
    },
    // 30s: danh sách user ít thay đổi, nhưng vẫn cần refetch khi admin tạo/
    // update user ở tab khác.
    staleTime: 30 * 1000,
  })
}
