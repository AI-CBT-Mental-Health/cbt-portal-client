/**
 * @file Bảo vệ route theo role.
 * - Chưa đăng nhập -> /login
 * - Sai role -> /login (kèm redirect về home role của user nếu muốn)
 * - Hợp lệ -> render children
 */
import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'

import { LoadingScreen } from './LoadingScreen'

import { useCurrentUser } from '@/features/auth/data/useAuth'
import { IdentitySetup } from '@/features/auth/ui/IdentitySetup'
import { useAuthStore } from '@/stores/authStore'

export function RoleGuard({ role, children }) {
  const { data: user, isPending, isError } = useCurrentUser()
  const clear = useAuthStore((state) => state.clear)

  useEffect(() => {
    if (isError) clear()
  }, [clear, isError])

  if (isPending) return <LoadingScreen />
  if (isError || !user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to="/login" replace />

  if (['client', 'therapist'].includes(user.role) && !user.identityConfirmedAt)
    return <IdentitySetup user={user} />
  return children || <LoadingScreen />
}
