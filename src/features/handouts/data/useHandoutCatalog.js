import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Hook CRUD catalog handout schema cho counselor.
 *
 * Theo yeu cau "bai tap phai do bac si tao, khong duoc hardcode", moi
 * counselor co the tao/sua/xoa handout schema cho caseload cua minh.
 * Endpoint: `/api/v1/handout-catalog` (BE module `handout-catalog`).
 *
 * Backend tra DTO kem `canEdit: boolean` de FE an/hien nut sua/xoa theo
 * quyen ma khong phai kiem tra role client-side.
 */

const RESOURCE = 'handout-catalog'

/**
 * List catalog handout ma counselor duoc thay (global + own personal).
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{handouts: object[]}>}
 */
export function useHandoutCatalog() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: 60 * 1000,
  })
}

/**
 * Lay chi tiet 1 handout theo id (kiem tra quyen o BE).
 *
 * @param {string} id
 */
export function useHandoutCatalogItem(id) {
  return useQuery({
    queryKey: [RESOURCE, id],
    queryFn: async () => {
      const data = await apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`)
      return data.handout
    },
    enabled: !!id,
    staleTime: 60 * 1000,
  })
}

/**
 * Counselor tao handout personal moi.
 */
export function useCreateHandoutCatalog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {object} */ body) =>
      apiFetch(RESOURCE, { method: 'POST', body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [RESOURCE] })
    },
  })
}

/**
 * Counselor/admin sua handout (BE kiem tra quyen).
 */
export function useUpdateHandoutCatalog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{id: string, patch: object}} */ { id, patch }) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`, { method: 'PUT', body: patch }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: [RESOURCE] })
      if (data?.handout?.id) {
        qc.invalidateQueries({ queryKey: [RESOURCE, data.handout.id] })
      }
    },
  })
}

/**
 * Counselor xoa handout personal cua minh (soft-delete).
 */
export function useDeleteHandoutCatalog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {string} */ id) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [RESOURCE] })
    },
  })
}