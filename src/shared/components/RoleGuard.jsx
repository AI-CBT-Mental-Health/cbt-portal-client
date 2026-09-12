import { Navigate } from 'react-router-dom'

import { LoadingScreen } from './LoadingScreen'

import { useAuthStore, useIsHydrating } from '@/stores/useAuthStore'

/**
 * Bảo vệ route theo role.
 * - Chưa đăng nhập -> /login
 * - Sai role -> / (sau này có thể /403)
 * - Hợp lệ -> render children
 */
export function RoleGuard({ role, children }) {
  const { user, isAuthenticated } = useAuthStore()
  const isHydrating = useIsHydrating()

  if (isHydrating) return <LoadingScreen />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role !== role) return <Navigate to="/" replace />

  return children
}
