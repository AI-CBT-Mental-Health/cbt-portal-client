import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'

import { apiFetch } from '@/core/http/httpClient'
import { getCurrentUser } from '@/data/mockAuth'
import { flattenInfinitePages, useInfiniteList } from '@/features/list-view/data/useInfiniteList'

/**
 * @file Quiz data hooks — đọc/ghi `/quizzes/*` của BE.
 *
 * Trước đây hook đọc `quiz-assignments.json` (seed tĩnh) rồi gộp overlay
 * localStorage. Nay toàn bộ nằm trong DB:
 *   - `GET  /quizzes`            → danh sách quiz (kèm số câu)
 *   - `GET  /quizzes/:id`        → quiz + câu hỏi (đáp án đã che)
 *   - `GET  /quizzes/assignments` → bài đã gán (client chỉ thấy của mình)
 *   - `GET  /quizzes/assignments/:id` → 1 assignment + các lần làm
 *   - `POST /quizzes`            → tạo quiz kèm câu hỏi
 *   - `POST /quizzes/assign`     → gán cho 1 hoặc nhiều bệnh nhân
 *   - `POST /quizzes/submit`     → nộp bài, BE chấm điểm
 *
 * `idBridge` không còn cần thiết: seed đã gom 3 hệ id cũ (`c-001`,
 * `client-001`, `client-c-001`) về 1 id thống nhất nên so sánh trực tiếp
 * là đúng.
 */

const RESOURCE = 'quizzes'
const ASSIGNMENTS_KEY = [RESOURCE, 'assignments']

/**
 * Danh sách bệnh nhân mà tham vấn viên phụ trách, dùng cho bước "chọn
 * bệnh nhân" khi giao bài tập.
 *
 * `GET /clients` đã tự lọc theo vai trò (therapist chỉ thấy bệnh nhân được
 * gán) nên hook không cần lọc lại phía client — lọc thêm ở đây chỉ làm lệch
 * số liệu với những bệnh nhân chưa được gán ai.
 *
 * Cursor pagination — trả shape phẳng (`clients`) cho tiện.
 *
 * @param {object} [options]
 * @param {number} [options.limit=50] — số bệnh nhân mỗi trang. Màn hình danh
 *   sách dùng load-more nên 50 là đủ; nơi không có load-more (vd modal giao
 *   bài) phải truyền `limit` lớn để bác sĩ thấy hết danh sách.
 */
export function useMyClients({ limit = 50 } = {}) {
  const query = useInfiniteList({
    resource: 'clients',
    queryKey: ['infinite', 'clients', 'mine', limit],
    limit,
    staleTime: 5 * 60 * 1000,
  })

  const clients = useMemo(
    () => flattenInfinitePages(query.data?.pages, 'clients'),
    [query.data?.pages],
  )

  return { ...query, clients }
}

/**
 * Danh sách quiz + các bài đã gán.
 *
 * Gộp 2 endpoint vào 1 hook vì mọi màn hình dùng đều cần cả hai: danh sách
 * "bài tập đã giao" lấy `assignments`, còn panel kết quả tra ngược `quizzes`
 * để hiện tên bài. Tách 2 hook sẽ khiến mỗi trang phải gọi cả 2.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{assignments: object[], quizzes: object[]}>}
 */
export function useQuizzes() {
  return useQuery({
    queryKey: ASSIGNMENTS_KEY,
    queryFn: async () => {
      const [assignments, quizzes] = await Promise.all([
        apiFetch(`${RESOURCE}/assignments`),
        apiFetch(RESOURCE),
      ])
      return {
        assignments: assignments.assignments || [],
        quizzes: quizzes.quizzes || [],
      }
    },
    staleTime: 60 * 1000,
  })
}

/**
 * Bài đã gán của 1 bệnh nhân (dùng ở hồ sơ bệnh nhân của tham vấn viên).
 *
 * @param {string} clientId
 */
export function useAssignmentsByClient(clientId) {
  const { data, isLoading } = useQuizzes()
  return {
    data: (data?.assignments || []).filter((a) => a.clientId === clientId),
    isLoading,
  }
}

/**
 * Bài đã gán cho chính bệnh nhân đang đăng nhập.
 *
 * BE đã ép `clientId = req.user.id` cho vai trò client nên không cần lọc ở
 * đây — nếu vẫn lọc thì điều kiện luôn đúng, chỉ là code thừa.
 *
 * @returns {{ assignments: object[], isLoading: boolean }}
 */
export function useMyAssignments() {
  const { data, isLoading } = useQuizzes()
  return { assignments: data?.assignments || [], isLoading }
}

/**
 * Chi tiết 1 assignment + danh sách lần làm.
 *
 * @param {string} assignmentId
 */
export function useAssignmentDetail(assignmentId) {
  return useQuery({
    queryKey: [...ASSIGNMENTS_KEY, assignmentId],
    queryFn: () => apiFetch(`${RESOURCE}/assignments/${encodeURIComponent(assignmentId)}`),
    enabled: !!assignmentId,
    staleTime: 30 * 1000,
  })
}

/**
 * Kết quả chi tiết của 1 bài đã nộp (chấm lại từ `QuizAttempt.responses`).
 *
 * Thay cho `getQuizResult()` đọc localStorage: lưu ở máy bệnh nhân thì
 * tham vấn viên mở máy khác là không thấy gì, và dữ liệu lâm sàng thì không
 * được nằm trên thiết bị người dùng.
 *
 * `result` là `null` khi bệnh nhân chưa nộp — đây là trạng thái bình thường
 * nên hook không coi là lỗi.
 *
 * @param {string} assignmentId
 * @returns {{ result: object|null, isLoading: boolean, isError: boolean }}
 */
export function useAssignmentResult(assignmentId) {
  const { data, isLoading, isError } = useQuery({
    queryKey: [...ASSIGNMENTS_KEY, assignmentId, 'result'],
    queryFn: () => apiFetch(`${RESOURCE}/assignments/${encodeURIComponent(assignmentId)}/result`),
    enabled: !!assignmentId,
    staleTime: 60 * 1000,
  })
  return { result: data?.result ?? null, attemptCount: data?.attemptCount ?? 0, isLoading, isError }
}

/**
 * Quiz + câu hỏi để làm bài.
 *
 * BE đã che đáp án (`toPublicQuestion`) trước khi gửi — client không thể tự
 * chấm trước khi nộp, nên việc chấm điểm phải do BE làm.
 *
 * @param {string} quizId
 */
export function useQuizDetail(quizId) {
  return useQuery({
    queryKey: [RESOURCE, 'detail', quizId],
    queryFn: () => apiFetch(`${RESOURCE}/${encodeURIComponent(quizId)}`),
    enabled: !!quizId,
    staleTime: 60 * 1000,
  })
}

/**
 * Tạo quiz mới kèm câu hỏi.
 *
 * Thay cho `saveQuiz` cũ (localStorage): bài soạn xong phải nằm trong DB thì
 * `POST /quizzes/assign` mới gán được, và bệnh nhân mới thấy bài khi mở.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useCreateQuiz() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {object} */ body) => apiFetch(RESOURCE, { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

/**
 * Gán quiz cho danh sách bệnh nhân.
 *
 * BE nhận `clientIds: string[]` và ghi trong 1 transaction — hoặc cả nhóm
 * thành công, hoặc không bệnh nhân nào nhận bài, tránh trạng thái "đã giao
 * cho N/người" mà UI vẫn báo thành công.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useAssignQuiz() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      /** @type {{quizId: string, clientIds: string[], clientName?: string, courseId?: string, sessionId?: number, dueDate?: string}} */ body,
    ) => apiFetch(`${RESOURCE}/assign`, { method: 'POST', body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_KEY })
      queryClient.invalidateQueries({ queryKey: ['learning'] })
      queryClient.invalidateQueries({ queryKey: ['homework'] })
    },
  })
}

/**
 * Bệnh nhân nộp bài — BE chấm điểm và cập nhật trạng thái assignment.
 *
 * @param {{ assignmentId: string, answers: Record<string, unknown>, startedAt?: string }} params
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useSubmitQuiz() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      /** @type {{assignmentId: string, answers: Record<string, unknown>, startedAt?: string}} */ body,
    ) => apiFetch(`${RESOURCE}/submit`, { method: 'POST', body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_KEY })
      queryClient.invalidateQueries({ queryKey: [RESOURCE] })
      queryClient.invalidateQueries({ queryKey: ['learning'] })
      queryClient.invalidateQueries({ queryKey: ['homework'] })
    },
  })
}

/**
 * Điền 1 bệnh nhân vào câu "người dùng hiện tại" — helper cho các trang cần
 * tham vấn viên khi hiển thị danh sách.
 *
 * @returns {object|null}
 */
export function useCurrentCounselorId() {
  const user = getCurrentUser()
  return user?.role === 'therapist' ? user.id : null
}
