import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

export function useLearning(clientId) {
  return useQuery({
    queryKey: ['learning', clientId],
    queryFn: () => apiFetch(`sessions/learning/${encodeURIComponent(clientId)}`),
    enabled: !!clientId,
    staleTime: 0,
    refetchInterval: 15000,
  })
}

export function useLearningRoom(sessionId) {
  return useQuery({
    queryKey: ['learning-room', sessionId],
    queryFn: () => apiFetch(`sessions/${encodeURIComponent(sessionId)}/room`, { method: 'POST' }),
    enabled: !!sessionId,
    staleTime: 0,
    refetchInterval: 5000,
  })
}
