import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import { authRepository } from './authRepository'

import { toast } from '@/app/providers/toastStore'
import { useAuthStore } from '@/stores/useAuthStore'

/**
 * Hook mutation cho login. Trả về mutation object của TanStack Query.
 */
export function useLoginMutation() {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)

  return useMutation({
    mutationFn: authRepository.login,
    onSuccess: (data) => {
      setSession({ user: data.user, token: data.token })
      toast.success(`Chào mừng ${data.user.fullName}`)
      navigate(data.user.role === 'therapist' ? '/therapist' : '/user', { replace: true })
    },
    onError: (err) => {
      toast.error(err.message || 'Đăng nhập thất bại')
    },
  })
}

export function useRegisterMutation() {
  const navigate = useNavigate()
  return useMutation({
    mutationFn: authRepository.register,
    onSuccess: () => {
      toast.success('Đăng ký thành công, vui lòng đăng nhập')
      navigate('/login')
    },
    onError: (err) => {
      toast.error(err.message || 'Đăng ký thất bại')
    },
  })
}
