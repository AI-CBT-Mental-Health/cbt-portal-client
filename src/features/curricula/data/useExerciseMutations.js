import { useMutation, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useExerciseMutations — sửa / xoá bài tập đã giao cho bệnh nhân.
 *
 * ## Hợp đồng API
 *
 * | Method | Endpoint                    | Body                                        | Response |
 * | ------ | --------------------------- | ------------------------------------------- | -------- |
 * | PATCH  | `/api/v1/exercises/:id`      | `{ title, description, dueDate, ... }`       | bài tập đã cập nhật |
 * | DELETE | `/api/v1/exercises/:id`      | —                                             | 204 |
 *
 * `PATCH` nhận cả bộ field của đề bài: `title` / `description` / `dueDate` /
 * `allowLateSubmission` / `materials` / `rubric` / `worksheetSnapshot`.
 * `worksheetSnapshot` và `rubric` là **provenance** của bài đang chạy — đổi
 * chúng sau khi bệnh nhân đã nộp sẽ làm bài nộp cũ không còn khớp schema, nên
 * BE trả 409; trang sửa chi tiết khoá hai phần này khi đã có bài nộp.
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
const EXERCISE_QUERY_KEYS = [
  ['learning'],
  ['exercises'],
  ['homework'],
  // Trang sửa chi tiết đọc `GET /exercises/:id/work` — không invalidate thì
  // mở lại vẫn thấy đề bài cũ.
  ['exercise-work'],
]

/**
 * Chuẩn hoá giá trị form về payload BE.
 *
 * BE chấp nhận `dueDate` là chuỗi `YYYY-MM-DD` **hoặc** `null` (không giới
 * hạn hạn nộp). `description` rỗng → `null` để xoá hướng dẫn cũ thay vì
 * lưu chuỗi rỗng.
 *
 * Các field **tuỳ chọn** (materials / rubric / allowLateSubmission /
 * worksheetSnapshot) chỉ được gửi khi có mặt trong form: `PATCH` chỉ cập nhật
 * field được gửi, nên gửi thừa sẽ vô tình xoá dữ liệu người dùng không đụng.
 *
 * @param {{title: string, description: string, dueDate: string, [key: string]: unknown}} form
 * @returns {Record<string, unknown>}
 */
export function toExercisePatch(form) {
  const description = form.description?.trim() ?? ''
  const dueDate = form.dueDate?.trim() ?? ''
  const patch = {
    title: form.title?.trim() ?? '',
    description: description === '' ? null : description,
    dueDate: dueDate === '' ? null : dueDate,
  }
  if ('materials' in form) patch.materials = form.materials ?? []
  if ('rubric' in form) patch.rubric = form.rubric ?? []
  if ('allowLateSubmission' in form) patch.allowLateSubmission = form.allowLateSubmission === true
  if ('worksheetSnapshot' in form) patch.worksheetSnapshot = form.worksheetSnapshot ?? null
  return patch
}

/**
 * Sửa bài tập đã giao.
 *
 * `form` có thể mang đủ bộ field của đề bài; field nào không có mặt thì
 * `toExercisePatch` bỏ qua để PATCH không vô tình xoá dữ liệu người dùng
 * không đụng tới.
 *
 * @param {{id: string, title: string, description: string, dueDate: string, [key: string]: unknown}} params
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
    mutationFn: ({ id }) => apiFetch(`/exercises/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: async () => {
      for (const queryKey of EXERCISE_QUERY_KEYS) {
        await cache.invalidateQueries({ queryKey })
      }
    },
  })
}
