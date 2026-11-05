import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useToastStore } from '@/app/providers/toastStore'
import { apiFetch, httpClient } from '@/core/http/httpClient'
import { lockVault } from '@/features/chat/domain/keyVault'
import { useAuthStore } from '@/stores/authStore'

/**
 * @file Auth data hooks — gọi API thật (`/api/v1/auth/*`).
 *
 * Token không nằm trong response: BE set httpOnly cookie. Vì vậy sau mỗi
 * lần đăng nhập/đăng ký xong ta chỉ lấy `user` để cập nhật store.
 */

/** Key chung để invalidate sau khi đổi trạng thái đăng nhập. */
const AUTH_KEY = ['auth', 'me']

/**
 * Đăng nhập. `POST /auth/login` set cookie phiên và trả `{ user, expiresIn }`.
 *
 * @param {{ onSuccess?: (user: import('@/stores/authStore').AuthUser) => void }} [opts]
 */
export function useLogin(opts = {}) {
  const push = useToastStore((s) => s.push)
  const setUser = useAuthStore((s) => s.setUser)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (/** @type {{email: string, password: string}} */ input) => {
      const result = await apiFetch('/auth/login', { method: 'POST', body: input })
      return result.user
    },
    onSuccess: (user) => {
      setUser(user)
      queryClient.setQueryData(AUTH_KEY, user)
      push('success', `Chào mừng ${user.fullName}`)
      opts.onSuccess?.(user)
    },
    onError: (err) => {
      push('error', err?.message || 'Đăng nhập thất bại')
    },
  })
}

/**
 * Đăng ký. `POST /auth/register` — BE chỉ nhận `role` là `client` hoặc
 * `therapist` (supervisor/admin chỉ tạo được qua seed).
 */
export function useRegister(opts = {}) {
  const push = useToastStore((s) => s.push)
  const setUser = useAuthStore((s) => s.setUser)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (
      /** @type {{email: string, fullName: string, role: string, password: string, phone?: string}} */ input,
    ) => {
      const result = await apiFetch('/auth/register', { method: 'POST', body: input })
      return result.user
    },
    onSuccess: (user) => {
      setUser(user)
      queryClient.setQueryData(AUTH_KEY, user)
      push('success', 'Đăng ký thành công')
      opts.onSuccess?.(user)
    },
    onError: (err) => {
      push('error', err?.message || 'Đăng ký thất bại')
    },
  })
}

/**
 * Đăng xuất. Gọi BE để thu hồi refresh token rồi mới xoá store — gọi store
 * trước sẽ khiến các request đang chờ vẫn giữ cookie cũ.
 */
export function useLogout() {
  const push = useToastStore((s) => s.push)
  const clear = useAuthStore((s) => s.clear)
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      // Dùng `httpClient` để đi qua interceptor (tự gắn CSRF token).
      await httpClient.post('/auth/logout', {}).catch(() => {
        // Đăng xuất phải luôn thành công phía client: nếu cookie đã hết hạn
        // thì BE trả 401/204, nhưng ta vẫn cần xoá phiên cục bộ.
      })
    },
    onSettled: () => {
      // Khoá vault TRƯỚC khi xoá user — private key đã giải mã phải biến mất
      // khỏi RAM ngay khi đăng xuất.
      if (user?.id) lockVault(user.id)
      clear()
      queryClient.clear()
      push('success', 'Đã đăng xuất')
    },
  })
}

/**
 * Đồng bộ lại user từ cookie. Gọi khi F5 để store khỏi lệch với server —
 * cookie có thể đã hết hạn trong lúc user đang mở trang.
 *
 * 401 ở đây KHÔNG phải lỗi: đó là trạng thái "chưa đăng nhập", nên trả
 * `null` thay vì ném ra để UI không nháy cảnh báo đỏ.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<import('@/stores/authStore').AuthUser|null>}
 */
export function useCurrentUser() {
  const setUser = useAuthStore((s) => s.setUser)
  const clear = useAuthStore((s) => s.clear)

  return useQuery({
    queryKey: AUTH_KEY,
    queryFn: async () => {
      const user = await apiFetch('/auth/me')
      setUser(user)
      return user
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
    onError: () => clear(),
  })
}
