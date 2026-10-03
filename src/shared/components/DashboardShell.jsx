import { NavLink, Outlet, useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui'
import { ROLE_LABELS } from '@/shared/constants/roles'
import { getCurrentUser, logoutMock } from '@/data/mockAuth'
import { cn } from '@/lib/utils'

const ROLE_NAV_ITEMS = {
  client: [
    { to: '/client/dashboard', label: 'Dashboard', icon: '🏠' },
    { to: '/client/intake', label: 'Đánh giá PHQ-9', icon: '📊' },
    { to: '/client/counselors', label: 'Tham vấn viên', icon: '👥' },
    { to: '/client/chat', label: 'Chat', icon: '💬' },
    { to: '/client/mood', label: 'Mood log', icon: '📝' },
    { to: '/client/exercises', label: 'Bài tập', icon: '✏️' },
    { to: '/client/articles', label: 'Bài viết', icon: '📰' },
  ],
  therapist: [
    { to: '/therapist/dashboard', label: 'Dashboard', icon: '🏠' },
    { to: '/therapist/clients', label: 'Khách hàng', icon: '👥' },
    { to: '/therapist/schedule', label: 'Lịch', icon: '📅' },
    { to: '/therapist/courses', label: 'Khóa học', icon: '📚' },
    { to: '/therapist/notes', label: 'Ghi chú', icon: '📝' },
    { to: '/therapist/profile', label: 'Hồ sơ', icon: '👤' },
  ],
  supervisor: [
    { to: '/supervisor/dashboard', label: 'Dashboard', icon: '🏠' },
    { to: '/supervisor/threads', label: 'Threads', icon: '💬' },
    { to: '/supervisor/reports', label: 'Báo cáo', icon: '📊' },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: '🏠' },
    { to: '/admin/users', label: 'Người dùng', icon: '👥' },
    { to: '/admin/counselors', label: 'Duyệt TVV', icon: '✅' },
    { to: '/admin/courses', label: 'Khóa học', icon: '📚' },
    { to: '/admin/articles', label: 'Bài viết', icon: '📰' },
    { to: '/admin/library', label: 'Thư viện', icon: '📖' },
    { to: '/admin/alerts', label: 'Cảnh báo', icon: '🚨' },
    { to: '/admin/sessions', label: 'Phiên', icon: '🗓️' },
    { to: '/admin/reports', label: 'Báo cáo', icon: '📊' },
  ],
}

/**
 * @file DashboardShell — sidebar + topbar cho tất cả role dashboards (client/therapist/supervisor/admin).
 * Thay thế iframe shell cũ (AppShell cũ chỉ render iframe).
 */
export function DashboardShell({ role }) {
  const navigate = useNavigate()
  const user = getCurrentUser()
  const items = ROLE_NAV_ITEMS[role] || []

  const handleLogout = () => {
    logoutMock()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-[var(--color-bg)]">
      <aside className="sticky top-0 hidden h-screen w-64 border-r border-[var(--color-border)] bg-[var(--color-surface)] md:flex md:flex-col">
        <div className="border-b border-[var(--color-border)] p-4">
          <div className="flex items-center gap-2 font-semibold">
            <span className="text-xl">🧠</span>
            <span>CBT Portal</span>
          </div>
          <div className="mt-2 inline-block rounded-full bg-[var(--color-brand-50)] px-2 py-0.5 text-xs font-medium text-[var(--color-brand-700)]">
            {ROLE_LABELS[role]}
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-[var(--gradient-eduwell)] text-white'
                    : 'text-[var(--color-text)] hover:bg-[var(--color-surface-2)]',
                )
              }
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4">
          <details className="md:hidden">
            <summary className="cursor-pointer list-none rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm">Menu</summary>
            <div className="absolute left-0 right-0 mt-2 border-b bg-white p-2">
              {items.map((item) => (
                <NavLink key={item.to} to={item.to} className="block rounded px-3 py-2 text-sm hover:bg-[var(--color-surface-2)]">
                  {item.icon} {item.label}
                </NavLink>
              ))}
            </div>
          </details>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm text-[var(--color-muted)]">{user?.fullName}</span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              Đăng xuất
            </Button>
          </div>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}