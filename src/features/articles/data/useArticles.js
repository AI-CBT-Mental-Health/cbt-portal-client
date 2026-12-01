import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Articles data hooks — đọc/ghi `GET|POST|PUT|DELETE /articles` của BE.
 *
 * Envelope BE trả về giống hệt file `public/data/articles.json` từng làm
 * seed nên không cần adapter ở tầng UI.
 */

const RESOURCE = 'articles'
// Route GHI của admin nằm ở /content-admin/<resource> (xem contentAdmin.routes.ts).
// Public read vẫn ở /articles. Hai route dùng chung Zod schema, FE chỉ cần đổi path.
const ADMIN_RESOURCE = 'content-admin/articles'

/**
 * Bài đã xuất bản, mới nhất lên đầu.
 *
 * BE trả toàn bộ bài (kể cả bản nháp) vì đó là dữ liệu công khai của ban
 * biên tập — lọc `published` ở đây để bảo đảm bài nháp không lọt lên
 * trang công khai dù admin có quên bỏ tick.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<object[]>}
 */
export function useArticles(page, limit = 50) {
  return useQuery({
    queryKey: page ? [RESOURCE, { page, limit }] : [RESOURCE],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE, {
        params: page ? { page, limit, published: 'true' } : {},
      })
      if (page) return { items: data.articles || [], total: data.total ?? 0 }
      return (data.articles || [])
        .filter((a) => a.published)
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    },
    staleTime: 60 * 1000,
  })
}

/** Tất cả bài gồm bản nháp — trang quản trị viên cần thấy để duyệt. */
export function useAllArticles(page, limit = 50) {
  return useQuery({
    queryKey: [RESOURCE, 'all', { page, limit }],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE, { params: page ? { page, limit } : {} })
      return page ? { items: data.articles || [], total: data.total ?? 0 } : data.articles || []
    },
    staleTime: 60 * 1000,
  })
}

/**
 * 1 bài theo id.
 *
 * BE chưa có `GET /articles/:id` mà danh sách bài công khai vẫn nhỏ (vài chục
 * bản ghi) nên lọc client-side thay vì thêm endpoint chỉ để tra 1 dòng.
 *
 * @param {string} id
 */
export function useArticle(id) {
  const { data, isLoading, isError } = useArticles()
  const found = (data || []).find((a) => a.id === id) || null
  return { data: found, isLoading, isError: isError || (!!id && !found && !isLoading) }
}

/** Tạo bài mới. `id` do BE sinh, client không tự đặt. */
export function useCreateArticle() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {object} */ body) => apiFetch(ADMIN_RESOURCE, { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

/** Sửa bài. */
export function useUpdateArticle() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{id: string}} */ { id, ...body }) =>
      apiFetch(`${ADMIN_RESOURCE}/${encodeURIComponent(id)}`, { method: 'PUT', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

/** Xoá bài (BE xoá mềm qua `deleted_at`). */
export function useDeleteArticle() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{id: string}} */ { id }) =>
      apiFetch(`${ADMIN_RESOURCE}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

/**
 * Xoá nhiều bài trong MỘT request.
 *
 * Vì sao không gọi `useDeleteArticle` N lần: `clinicalLimiter` cho phép 30
 * req / 15 phút nên xoá 50 bài sẽ bị 429 giữa chừng, để lại trạng thái
 * nửa vời. BE cũng ghi audit theo từng batch nên gọi N lần sẽ tạo N audit
 * row rời rạc thay vì một bản ghi "xoá 50 bài".
 *
 * BE endpoint: `POST /content-admin/articles/bulk-delete` body `{ ids }`.
 */
export function useBulkDeleteArticles() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{ids: string[]}} */ { ids }) =>
      apiFetch(`${ADMIN_RESOURCE}/bulk-delete`, { method: 'POST', body: { ids } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}
