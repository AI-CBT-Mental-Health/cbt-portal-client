import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/core/http/httpClient'

/** Assigned file submissions, scoped by the authenticated user's permissions. */
export function useMyHomework() {
  const query = useQuery({
    queryKey: ['homework', 'mine'],
    queryFn: () => apiFetch('/exercises'),
    staleTime: 30000,
  })
  const exercises = query.data?.exercises || []
  return { ...query, homework: exercises, exercises }
}
