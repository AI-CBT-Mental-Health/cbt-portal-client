import { useMutation, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useExerciseMutations — sửa / xoá bài tập đã giao cho bệnh nhân.
 *
 * ## Hợp đồng API
 *
 * | Method | Endpoint                    | Body                                        | Response |
 * | ------ | --------------------------- | ------------------------------------------- | -------- |
 * | PATCH  | `/api/v1/exercises/:id`      | `{ title, description, dueDate }`            | bài tập đã cập nhật |
 * | DELETE | `/api/v1/exercises/:id`      | —                                             | 204 |
 *
 * `PATCH` chỉ nhận 3 trường mà tham vấn viên được sửa: tiêu đề, hướng dẫn
 * và hạn nộp. Không sửa `materials` / `worksheetSnapshot` vì ảnh chụp
 * worksheet là **provenance** của bài đang chạy — đổi nó sẽ làm bài nộp cũ
 * không còn khớp schema.
 *
 * ## Cache cần vô hiệu hoá
 *
 * Bài tập xuất hiện ở nhiều nơi, mỗi nơi một query key:
 *  - `['learning', clientId]` — `GET sessions/learning/:clientId` trả về
 *    `assignments` (danh sách bài của bệnh nhân) → nơi `LearningWorkspace`
 *    đọc danh sách bài tập của buổi.
 *  - `['exercises', 'mine']` — `useMyExercises`, dùng ở trang bài tập của client.
 *  - `['homework', 'mine']` — `useMyHomework`, alias của cùng endpoint.
 *
 * Invalidate cả 3 để không còn màn hình nào hiện bài cũ.
 */

/** Query key chứa danh sách bài tập — dùng chung để invalidate nhất quán. */
const EXERCISE_QUERY_KEYS = [['learning'], ['exercises'], ['homework']]

/**
 * Chuẩn hoá giá trị ô form về payload BE.
 *
 * BE chấp nhận `dueDate` là chuỗi `YYYY-MM-DD` **hoặc** `null` (không giới
 * hạn hạn nộp). `description` rỗng → `null` để xoá hướng dẫn cũ thay vì
 * lưu chuỗi rỗng.
 *
 * @param {{title: string, description: string, dueDate: string}} form
 * @returns {{title: string, description: string|null, dueDate: string|null}}
 */
export function toExercisePatch(form) {
  const description = form.description?.trim() ?? ''
  const dueDate = form.dueDate?.trim() ?? ''
  return {
    title: form.title?.trim() ?? '',
    description: description === '' ? null : description,
    dueDate: dueDate === '' ? null : dueDate,
  }
}

/**
 * Sửa bài tập đã giao.
 *
 * @param {{id: string, title: string, description: string, dueDate: string}} params
 * @returns {import('@tanstack/react-query').UseMutationResult<any, Error, any>}
 */
export function useUpdateExercise() {
  const cache = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...form }) =>
      apiFetch(`/exercises/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: toExercisePatch(form),
      }),
    onSuccess: async () => {
      for (const queryKey of EXERCISE_QUERY_KEYS) {
        await cache.invalidateQueries({ queryKey })
      }
    },
  })
}

/**
 * Xoá bài tập đã giao (xoá mềm ở BE).
 *
 * @param {{id: string}} params
 * @returns {import('@tanstack/react-query').UseMutationResult<any, Error, any>}
 */
export function useDeleteExercise() {
  const cache = useQueryClient()
  return useMutation({
    mutationFn: ({ id }) =>
      apiFetch(`/exercises/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: async () => {
      for (const queryKey of EXERCISE_QUERY_KEYS) {
        await cache.invalidateQueries({ queryKey })
      }
    },
  })
}
