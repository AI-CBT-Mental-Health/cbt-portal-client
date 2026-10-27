import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'
import { useAuthStore } from '@/stores/authStore'

const PROFILE_KEY = ['account', 'profile']

export function useAccountProfile() {
  return useQuery({
    queryKey: PROFILE_KEY,
    queryFn: async () => (await apiFetch('/account/profile')).profile,
    staleTime: 60 * 1000,
  })
}

export function useUpdateAccountProfile() {
  const queryClient = useQueryClient()
  const setUser = useAuthStore((state) => state.setUser)

  return useMutation({
    mutationFn: async (patch) =>
      (await apiFetch('/account/profile', { method: 'PATCH', body: patch })).profile,
    onSuccess: (profile) => {
      queryClient.setQueryData(PROFILE_KEY, profile)
      setUser({ ...useAuthStore.getState().user, ...profile })
    },
  })
}
