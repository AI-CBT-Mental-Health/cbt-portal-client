import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Handouts data hooks — đọc qua `/handouts` (endpoint công khai trả
 * `handouts[]`), ghi qua `/content-admin/handouts` (endpoint admin có ownership
 * guard + audit log). Hai route trả cùng shape `handouts[]` nên FE không cần
 * đổi parsing. Tách tương tự pattern `useQuestionBank`.
 */

const READ_RESOURCE = 'handouts'
const WRITE_RESOURCE = 'content-admin/handouts'

/** @returns {import('@tanstack/react-query').UseQueryResult<{handouts: object[]}>} */
export function useHandouts(page, limit = 50) {
  return useQuery({
    queryKey: page ? [READ_RESOURCE, { page, limit }] : [READ_RESOURCE],
    queryFn: () => apiFetch(READ_RESOURCE, { params: page ? { page, limit } : undefined }),
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 1 handout theo id.
 *
 * @param {string} id
 */
export function useHandout(id) {
  return useQuery({
    queryKey: [READ_RESOURCE, id],
    queryFn: async () => {
      const data = await apiFetch(READ_RESOURCE)
      const found = (data.handouts || []).find((h) => h.id === id)
      if (!found) throw new Error('Không tìm thấy handout')
      return found
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * @param {string} category
 */
export function useHandoutsByCategory(category) {
  const { data, ...rest } = useHandouts()
  return {
    ...rest,
    data: (data?.handouts || []).filter((h) => h.category === category),
  }
}

export function useCreateHandout() {
  const queryClient = useQueryClient()
  return useMutation({
    // Dùng WRITE_RESOURCE (`content-admin/handouts`) để đi qua ownership
    // guard + audit log của admin endpoint. Endpoint public `/handouts` chỉ
    // đọc (GET) — POST sẽ trả 404 vì không mount router.
    mutationFn: (/** @type {object} */ body) => apiFetch(WRITE_RESOURCE, { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [READ_RESOURCE] }),
  })
}

export function useUpdateHandout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{id: string}} */ { id, ...body }) =>
      apiFetch(`${WRITE_RESOURCE}/${encodeURIComponent(id)}`, { method: 'PUT', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [READ_RESOURCE] }),
  })
}

export function useDeleteHandout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{id: string}} */ { id }) =>
      apiFetch(`${WRITE_RESOURCE}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [READ_RESOURCE] }),
  })
}

/**
 * Xoá nhiều handout trong MỘT request.
 *
 * Vì sao không gọi `useDeleteHandout` N lần: `clinicalLimiter` cho phép 30
 * req / 15 phút nên xoá 50 handout sẽ bị 429 giữa chừng, để lại trạng thái
 * nửa vời. BE cũng ghi audit theo từng batch nên gọi N lần sẽ tạo N audit
 * row rời rạc thay vì một bản ghi "xoá 50 handout".
 *
 * BE endpoint: `POST /content-admin/handouts/bulk-delete` body `{ ids }`.
 */
export function useBulkDeleteHandouts() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{ids: string[]}} */ { ids }) =>
      apiFetch(`${WRITE_RESOURCE}/bulk-delete`, { method: 'POST', body: { ids } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [READ_RESOURCE] }),
  })
}
