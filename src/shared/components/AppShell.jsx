/**
 * @file Layout shell chính: header + outlet. Mount quanh mọi route trong
 * `src/app/router.jsx`.
 *
 * Auth check đơn giản ở đây (chuyển về /login nếu chưa auth và KHÔNG đang ở trang
 * public); route-level guard chi tiết theo role dùng `<RoleGuard>`.
 *
 * Trang public (/login, /register) KHÔNG bọc AppShell — xem `router.jsx`.
 */
import { LogOut, MessageSquare, User } from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'

import { LoadingScreen } from './LoadingScreen'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ROLE_THERAPIST, ROLE_USER } from '@/shared/constants/roles'
import { useAuthStore, useIsHydrating } from '@/stores/useAuthStore'

/**
 * Whitelist các path KHÔNG cần auth.
 * Lưu ý: /login và /register đã được tách khỏi AppShell ở router.jsx — danh sách
 * này chỉ là defense-in-depth phòng trường hợp AppShell bị mount nhầm chỗ.
 */
const PUBLIC_PATHS = Object.freeze(['/login', '/register'])

/**
 * Layout shell chính: header + outlet.
 * Auth check đơn giản ở đây; route-level guard chi tiết hơn dùng RoleGuard.
 */
export function AppShell() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isAuthenticated, logout } = useAuthStore()
  const isHydrating = useIsHydrating()

  if (isHydrating) return <LoadingScreen />

  if (!isAuthenticated && !PUBLIC_PATHS.includes(location.pathname)) {
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container flex h-14 items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <MessageSquare className="h-5 w-5" />
            <span>CBT Portal</span>
          </Link>

          <nav className="flex items-center gap-2 text-sm">
            {user?.role === ROLE_USER && (
              <Button asChild variant="ghost" size="sm">
                <Link to="/user">Dashboard</Link>
              </Button>
            )}
            {user?.role === ROLE_THERAPIST && (
              <Button asChild variant="ghost" size="sm">
                <Link to="/therapist">Dashboard</Link>
              </Button>
            )}
            {isAuthenticated && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Tài khoản">
                    <User className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>{user?.fullName ?? user?.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => {
                      logout()
                      navigate('/login', { replace: true })
                    }}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </nav>
        </div>
      </header>

      <main className="container py-6">
        <Outlet />
      </main>
    </div>
  )
}
