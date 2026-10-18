import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useHomeVideoAdmin — CRUD cho video giới thiệu trên landing.
 *
 * Khác với các bảng content khác (faq, how-it-works, ...) bảng `home_videos`
 * chỉ chứa TỐI ĐA 1 row đang published — landing chỉ hiển thị 1 video.
 * Vì vậy:
 *  - `useCurrent()` trả về row hiện tại (kể cả soft-delete) cho form edit.
 *  - `useUpsert()` tạo mới hoặc cập nhật row (theo `id` nếu truyền).
 *  - `useRemove()` soft-delete row hiện tại.
 *
 * Endpoint:
 *  - GET    /content-admin/home-videos   → lấy row hiện tại cho form edit
 *  - POST   /content-admin/home-videos   → upsert
 *  - DELETE /content-admin/home-videos   → soft-delete row hiện tại
 */

const ADMIN_PATH = 'content-admin/home-videos'
const PUBLIC_PATH = 'home-videos'

/**
 * Hook đọc video hiện tại (admin view — kể cả soft-delete).
 * Trả về `null` nếu chưa có row nào.
 */
export function useHomeVideoAdminCurrent() {
  return useQuery({
    queryKey: ['home-video-admin'],
    queryFn: async () => {
      const data = await apiFetch(ADMIN_PATH)
      return data.video || null
    },
    staleTime: 30 * 1000,
  })
}

/**
 * Hook upsert (create/update). Vì chỉ có 1 row active, body KHÔNG cần truyền
 * `id` cho lần tạo đầu tiên — server sẽ tự sinh.
 *
 * @example
 *   const upsert = useHomeVideoAdminUpsert()
 *   upsert.mutate({
 *     provider: 'youtube',
 *     src: 'https://www.youtube.com/watch?v=...',
 *     title: '...',
 *     published: true,
 *   })
 */
export function useHomeVideoAdminUpsert() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => apiFetch(ADMIN_PATH, { method: 'POST', body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['home-video'] })
      qc.invalidateQueries({ queryKey: ['home-video-admin'] })
    },
  })
}

/**
 * Hook soft-delete row hiện tại. Landing sẽ trở về `{ video: null }`.
 */
export function useHomeVideoAdminRemove() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => apiFetch(ADMIN_PATH, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['home-video'] })
      qc.invalidateQueries({ queryKey: ['home-video-admin'] })
    },
  })
}

// Re-export các constant path để admin page dùng khi invalidate thủ công.
export { PUBLIC_PATH, ADMIN_PATH }