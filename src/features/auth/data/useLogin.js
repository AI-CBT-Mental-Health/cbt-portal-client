import { useMutation } from '@tanstack/react-query'

import { loginMock } from '@/data/mockAuth'
import { useToastStore } from '@/app/providers/toastStore'

/**
 * Login mutation. Wraps mockAuth.loginMock với react-query để cache + retry
 * + loading state chuẩn. Khi tích hợp BE thật, đổi loginMock → httpClient.
 *
 * @param {{ onSuccess?: (user: any) => void }} opts
 */
export function useLogin(opts = {}) {
  const push = useToastStore((s) => s.push)
  return useMutation({
    mutationFn: async (/** @type {{email: string, password: string}} */ input) => {
      return loginMock(input.email, input.password)
    },
    onSuccess: (user) => {
      push('success', `Chào mừng ${user.fullName}`)
      opts.onSuccess?.(user)
    },
    onError: (err) => {
      push('error', err?.message || 'Đăng nhập thất bại')
    },
  })
}