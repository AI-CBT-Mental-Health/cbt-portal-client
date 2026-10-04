import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'
import { getCurrentUser } from '@/data/mockAuth'
import {
  assignQuiz,
  mergeWithSeed,
  saveQuiz,
  updateAssignment,
} from '@/data/mockQuizAssignments'
import { isSameClient } from '@/core/idBridge'

/**
 * @file Quiz data hooks.
 *
 * Đọc: seed từ `quiz-assignments.json` qua mockApiAdapter, rồi gộp thêm phần
 * lưu cục bộ (`mockQuizAssignments`) — vì `mockApiAdapter` chỉ hỗ trợ GET nên
 * mọi mutation đi thẳng qua module localStorage.
 */

const RESOURCE = 'quiz-assignments'

/**
 * Lấy danh sách client mà 1 tham vấn viên đang phụ trách, dùng cho bước
 * "chọn bệnh nhân" khi giao bài tập.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{clients: object[]}>}
 */
export function useMyClients() {
  return useQuery({
    queryKey: ['clients', 'mine'],
    queryFn: async () => {
      const data = await apiFetch('clients')
      const user = getCurrentUser()
      // `clients.json` dùng id `c-001` còn mockAuth cũng dùng `c-001`, nên so
      // trực tiếp được; vẫn dùng isSameClient để chịu được cả 2 hệ id.
      const clients = (data.clients || []).filter((c) => {
        const assigned = c.assignedCounselorId
        if (!assigned) return true
        return isSameClient(assigned, user?.id) || assigned === user?.fullName
      })
      return { clients }
    },
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{assignments: object[], quizzes: object[]}>}
 */
export function useQuizzes() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: async () => {
      const seed = await apiFetch(RESOURCE)
      return mergeWithSeed(seed)
    },
    staleTime: 60 * 1000,
  })
}

/**
 * @param {string} quizId
 */
export function useQuiz(quizId) {
  const { data } = useQuizzes()
  const quiz = data?.quizzes?.find((q) => q.id === quizId) || null
  return { data: quiz, isLoading: false }
}

/**
 * @param {string} clientId
 */
export function useAssignmentsByClient(clientId) {
  const { data, isLoading } = useQuizzes()
  const assignments = (data?.assignments || []).filter((a) =>
    isSameClient(a.clientId, clientId),
  )
  return { data: assignments, isLoading }
}

/**
 * Assignments của client hiện tại (lấy từ mockAuth).
 * So sánh bằng `isSameClient` vì `clients.json`/`mockAuth` dùng `c-001` còn
 * seed `quiz-assignments.json` dùng `client-001`.
 *
 * @returns {{ assignments: object[], isLoading: boolean }}
 */
export function useMyAssignments() {
  const { data, isLoading } = useQuizzes()
  const user = getCurrentUser()
  const assignments = (data?.assignments || []).filter(
    (a) => isSameClient(a.clientId, user?.id) || a.clientName === user?.fullName,
  )
  return { assignments, isLoading }
}

/**
 * Lưu quiz nháp (therapist bấm "Lưu nháp").
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useSaveQuizDraft() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ quiz, meta }) => saveQuiz(quiz, meta),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

/**
 * Giao quiz cho danh sách bệnh nhân.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useAssignQuiz() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ quiz, clients, options }) => assignQuiz(quiz, clients, options),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

/**
 * Bệnh nhân nộp bài xong → cập nhật trạng thái + điểm của assignment.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useCompleteAssignment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, score }) =>
      updateAssignment(id, {
        status: 'completed',
        score: score ?? null,
        completedAt: new Date().toISOString(),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}