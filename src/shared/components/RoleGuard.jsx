/**
 * @file Bảo vệ route theo role.
 * - Chưa đăng nhập -> /login
 * - Sai role -> /login (kèm redirect về home role của user nếu muốn)
 * - Hợp lệ -> render children
 */
import { Navigate } from 'react-router-dom'

import { LoadingScreen } from './LoadingScreen'

import { getCurrentUser } from '@/data/mockAuth'

export function RoleGuard({ role, children }) {
  const user = getCurrentUser()

  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to="/login" replace />

  return children || <LoadingScreen />
}
