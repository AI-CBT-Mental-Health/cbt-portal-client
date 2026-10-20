/**
 * @file useAuditLogs — React Query hooks cho Admin Audit Logs & Stats.
 *
 *  - `useAuditLogs(filters)`   GET  /audit
 *  - `useAuditStats()`         GET  /audit/stats
 *  - `useExportAuditLog()`     trigger download CSV
 *  - `usePurgeAuditLog()`      DELETE /audit?before=...
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

const RESOURCE = 'audit'

/**
 * @typedef {object} AuditLogFilter
 * @property {string} [actorId]
 * @property {string} [action]
 * @property {string} [entity]
 * @property {string} [userId]
 * @property {string} [from]   — ISO date string
 * @property {string} [to]     — ISO date string
 * @property {number} [limit]
 */

/**
 * Lấy audit log với filter.
 * Supervisor + admin.
 *
 * @param {AuditLogFilter} filters
 * @returns {import('@tanstack/react-query').UseQueryResult<{auditLogs: object[], count: number}>}
 */
export function useAuditLogs(filters = {}) {
  return useQuery({
    queryKey: [RESOURCE, filters],
    queryFn: () => apiFetch(RESOURCE, { params: filters }),
    staleTime: 30 * 1000,
  })
}

/**
 * Lấy audit stats dashboard — admin only.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<object>}
 */
export function useAuditStats() {
  return useQuery({
    queryKey: [RESOURCE, 'stats'],
    queryFn: () => apiFetch(`${RESOURCE}/stats`),
    staleTime: 60 * 1000,
  })
}

/**
 * Download CSV export — trả về Promise<void>.
 * Dùng cho nút "Xuất CSV".
 *
 * @param {{ from?: string, to?: string }} params
 * @returns {{ mutate: () => void, mutateAsync: () => Promise<void> }}
 */
export function useExportAuditLog(params = {}) {
  return {
    mutate() {
      const qs = new URLSearchParams()
      if (params.from) qs.set('from', params.from)
      if (params.to) qs.set('to', params.to)
      const query = qs.toString() ? `?${qs.toString()}` : ''
      const url = `${import.meta.env.VITE_API_URL ?? ''}/api/v1/${RESOURCE}/export${query}`
      // Dùng fetch thay vì apiFetch vì cần handle binary response
      const token = document.cookie
        .split('; ')
        .find((r) => r.startsWith('cbt_access='))
        ?.split('=')[1]
      fetch(url, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
      })
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`)
          return r.blob()
        })
        .then((blob) => {
          const a = document.createElement('a')
          a.href = URL.createObjectURL(blob)
          a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`
          a.click()
          URL.revokeObjectURL(a.href)
        })
        .catch((err) => {
          console.error('Export audit CSV failed:', err)
          throw err
        })
    },
    mutateAsync() {
      return new Promise((resolve, reject) => {
        const qs = new URLSearchParams()
        if (params.from) qs.set('from', params.from)
        if (params.to) qs.set('to', params.to)
        const query = qs.toString() ? `?${qs.toString()}` : ''
        const url = `${import.meta.env.VITE_API_URL ?? ''}/api/v1/${RESOURCE}/export${query}`
        const token = document.cookie
          .split('; ')
          .find((r) => r.startsWith('cbt_access='))
          ?.split('=')[1]
        fetch(url, {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          credentials: 'include',
        })
          .then((r) => {
            if (!r.ok) throw new Error(`HTTP ${r.status}`)
            return r.blob()
          })
          .then((blob) => {
            const a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`
            a.click()
            URL.revokeObjectURL(a.href)
            resolve()
          })
          .catch(reject)
      })
    },
  }
}

/**
 * Xoá audit log cũ hơn ngày chỉ định — admin only.
 * Sau khi purge thành công → invalidate audit queries.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function usePurgeAuditLog() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ before }) => {
      const qs = new URLSearchParams({ before })
      return apiFetch(`${RESOURCE}?${qs.toString()}`, { method: 'DELETE' })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [RESOURCE] })
    },
  })
}
