import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'
import { getCurrentUser } from '@/data/mockAuth'

/**
 * @file Quiz data hooks.
 *
 * Mock: dùng localStorage + quiz-assignments.json (qua mockApiAdapter).
 */

const RESOURCE = 'quiz-assignments'

/**
 * Map mockAuth user id (c-001) → json clientId (client-001).
 * Mock data hard-codes client IDs with "client-" prefix.
 *
 * @param {string | undefined} userId
 * @returns {string | null}
 */
function resolveClientId(userId) {
  if (!userId) return null
  return `client-${userId.replace(/^c-/, '')}`
}

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{assignments: object[], quizzes: object[]}>}
 */
export function useQuizzes() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: 60 * 1000,
  })
}

/**
 * @param {string} quizId
 */
export function useQuiz(quizId) {
  return useQuery({
    queryKey: [RESOURCE, 'quiz', quizId],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      return data.quizzes?.find((q) => q.id === quizId) || null
    },
    enabled: !!quizId,
    staleTime: 60 * 1000,
  })
}

/**
 * @param {string} clientId
 */
export function useAssignmentsByClient(clientId) {
  return useQuery({
    queryKey: [RESOURCE, 'client', clientId],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      return (data.assignments || []).filter((a) => a.clientId === clientId)
    },
    enabled: !!clientId,
    staleTime: 30 * 1000,
  })
}

/**
 * Assignments của client hiện tại (lấy từ mockAuth).
 * Match bằng clientId resolved từ user.id, fallback match theo fullName.
 *
 * @returns {{ assignments: object[], isLoading: boolean }}
 */
export function useMyAssignments() {
  const { data, isLoading } = useQuizzes()
  const user = getCurrentUser()
  const myClientId = resolveClientId(user?.id)
  const assignments = (data?.assignments || []).filter(
    (a) => a.clientId === myClientId || a.clientName === user?.fullName,
  )
  return { assignments, isLoading }
}