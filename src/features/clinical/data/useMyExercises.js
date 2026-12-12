import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useMyExercises — danh sách bài tập (homework) của client đang đăng nhập.
 *
 * BE route: `GET /api/v1/exercises` — server ép `clientId = req.user.id` cho
 * role `client` (xem `api-cbt-portal-client/src/modules/exercises/presentation/exercises.routes.ts`).
 * Trả về `{ exercises: ExerciseDto[] }`, mỗi item kèm `sessionNumber` (số
 * buổi trong curriculum) do BE JOIN từ `curriculum_sessions`.
 *
 * Status enum trên BE: `'assigned' | 'in_progress' | 'submitted' | 'graded'`.
 * FE cũ từng hiển thị `'new'` cho `assigned` — hook này giữ nguyên enum để
 * component gọi tự quyết định cách hiển thị (label mapping, badge color).
 *
 * @typedef {object} ExerciseDto
 * @property {string} id
 * @property {string} clientId
 * @property {string|null} counselorId
 * @property {string} title
 * @property {string|null} description
 * @property {string|null} dueDate   // YYYY-MM-DD hoặc ISO datetime
 * @property {string|null} sessionId // FK `curriculum_sessions.id`
 * @property {number|null} sessionNumber // số buổi (do BE gắn)
 * @property {'assigned'|'in_progress'|'submitted'|'graded'} status
 * @property {string|null} submittedAt
 * @property {string|null} answer
 * @property {number|null} gradeScore
 * @property {string|null} gradeFeedback
 * @property {string|null} gradedById
 * @property {string} createdAt
 * @property {string} updatedAt
 */

const RESOURCE = 'exercises'
const STALE = 30 * 1000

/**
 * Một trang bài tập của client đang đăng nhập.
 *
 * BE đã phân trang sẵn (`page`/`limit`, trả kèm `total` + `counts`), nên FE
 * **không** tải toàn bộ danh sách rồi tự cắt trang: bệnh nhân có thể có hàng
 * trăm bài, tải hết một lần là payload lớn và render chậm.
 *
 * `counts` là số bài theo từng trạng thái trên **toàn bộ** danh sách (không
 * phải trang hiện tại) — dùng cho dòng "x/y bài đã hoàn thành".
 *
 * @param {{page?: number, limit?: number, enabled?: boolean}} [options]
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   exercises: ExerciseDto[], total: number, counts: Record<string, number>,
 *   page: number, limit: number, hasMore: boolean,
 * }>}
 */
export function useMyExercisesPage({ page = 1, limit = 20, enabled = true } = {}) {
  return useQuery({
    queryKey: [RESOURCE, 'mine', { page, limit }],
    queryFn: () =>
      apiFetch(RESOURCE, {
        params: { page, limit },
      }),
    staleTime: STALE,
    enabled,
  })
}

/**
 * Lấy danh sách bài tập của client đang đăng nhập. Nếu user không phải
 * `client`, route vẫn trả row của chính user (vì BE dùng `req.user.id` khi
 * role=client; counselor/admin sẽ thấy tất cả nếu không truyền `clientId`).
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{exercises: ExerciseDto[]}>}
 */
export function useMyExercises() {
  return useQuery({
    queryKey: [RESOURCE, 'mine'],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: STALE,
  })
}

/** Hook tiện ích: flatten `data.exercises` ra mảng. */
export function useMyExercisesList() {
  const { data, ...rest } = useMyExercises()
  return {
    ...rest,
    exercises: (data?.exercises || []).slice().sort((a, b) => {
      // Sắp xếp: in_progress trước, rồi assigned, rồi submitted/graded.
      // Sau đó theo dueDate ASC (sắp hạn trước), null cuối.
      const order = { in_progress: 0, assigned: 1, submitted: 2, graded: 3 }
      const diff = (order[a.status] ?? 9) - (order[b.status] ?? 9)
      if (diff !== 0) return diff
      const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Infinity
      const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Infinity
      return aDue - bDue
    }),
  }
}
