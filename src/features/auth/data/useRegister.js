import { useMutation } from '@tanstack/react-query'

import { registerMock } from '@/data/mockAuth'
import { useToastStore } from '@/app/providers/toastStore'

/**
 * Register mutation. Tương tự useLogin — wrap mockAuth.registerMock.
 *
 * @param {{ onSuccess?: (user: any) => void }} opts
 */
export function useRegister(opts = {}) {
  const push = useToastStore((s) => s.push)
  return useMutation({
    mutationFn: async (/** @type {{email: string, fullName: string, role: string, specialty?: string, password: string}} */ input) => {
      return registerMock(input)
    },
    onSuccess: (user) => {
      push('success', 'Đăng ký thành công')
      opts.onSuccess?.(user)
    },
    onError: (err) => {
      push('error', err?.message || 'Đăng ký thất bại')
    },
  })
}