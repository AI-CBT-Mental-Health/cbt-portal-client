import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'
import { useAuthStore } from '@/stores/authStore'

const PROFILE_KEY = ['account', 'profile']
/** Query key của `useCurrentUser` — cache user cho header `UserAvatarDropdown`. */
const AUTH_KEY = ['auth', 'me']
/**
 * Danh sách có hiển thị avatar người dùng. Sau khi đổi ảnh phải nạp lại thì
 * danh sách khách hàng / hộp thư chat mới thấy ảnh mới.
 */
const AVATAR_CONSUMER_KEYS = [
  ['chat', 'threads'],
  ['clients'],
  ['infinite', 'clients'],
  ['counselors'],
]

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

      // Header + mọi nơi đọc authStore phải thấy ảnh mới ngay, không cần F5.
      // `avatar` có thể là `null` (gỡ ảnh) nên merge tường minh thay vì spread
      // để không giữ lại giá trị cũ khi BE trả về null.
      const current = useAuthStore.getState().user
      const nextUser = current
        ? { ...current, ...profile, avatar: profile.avatar ?? null }
        : current
      setUser(nextUser)
      if (nextUser) queryClient.setQueryData(AUTH_KEY, nextUser)

      // Danh sách chat/khách hàng cache avatar của từng người — nạp lại để
      // ảnh trong hộp thư và roster khớp với hồ sơ vừa đổi.
      for (const queryKey of AVATAR_CONSUMER_KEYS) {
        queryClient.invalidateQueries({ queryKey })
      }
    },
  })
}
