import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Quiz data hooks.
 *
 * Mock: dùng localStorage + quiz-assignments.json (qua mockApiAdapter).
 */

const RESOURCE = 'quiz-assignments'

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