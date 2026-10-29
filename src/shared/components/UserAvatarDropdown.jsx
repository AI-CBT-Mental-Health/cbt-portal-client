import { LogOut } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'

import { cn } from '@/lib/utils'
import { ROLE_LABELS } from '@/shared/constants/roles'

/**
 * @file UserAvatarDropdown — dropdown menu gắn với avatar ở header.
 *
 * Dùng chung cho cả `ClientDashboardShell` và `StaffDashboardShell` để đẩy
 * các nav items phụ (cấu hình tài khoản, bảo mật, thông báo, xóa tài khoản)
 * ra khỏi shell, tránh "nhồi" navigation chính.
 *
 * Cài đặt:
 * - Dùng `<details>/<summary>` để đồng nhất pattern với mobile menu hiện có
 *   (xem `ClientMobileMenu`, `StaffMobileMenu` trong DashboardShell.jsx),
 *   không phụ thuộc thư viện ngoài.
 * - Click ngoài hoặc bấm ESC sẽ đóng (qua `useEffect` + `details` ref).
 * - Click vào 1 NavLink bên trong cũng tự đóng (NavLink onClick).
 *
 * @param {object} props
 * @param {object} [props.user] - thông tin user từ authStore (fullName, email)
 * @param {Array<{to: string, label: string, icon?: any}>} props.items -
 *   các nav items phụ. Rỗng → chỉ hiển thị Logout.
 * @param {string} [props.role] - role key ('client'|'therapist'|...) cho badge
 * @param {function} props.onLogout - handler khi bấm Đăng xuất
 * @param {'header'|'sidebar'} [props.variant='header'] - 'header' nhỏ gọn ở
 *   góc phải topbar; 'sidebar' dùng cho user card cuối sidebar staff.
 */
export function UserAvatarDropdown({ user, items = [], role, onLogout, variant = 'header' }) {
  const detailsRef = useRef(null)
  const initial = (user?.fullName ?? 'U').charAt(0).toUpperCase()
  const roleLabel = role ? ROLE_LABELS[role] : null

  // Đóng khi click ra ngoài hoặc bấm ESC. Không đăng ký listener nếu menu
  // đang đóng để tránh gắn callback thừa (xem cùng pattern trong Drawer).
  useEffect(() => {
    const details = detailsRef.current
    if (!details) return undefined

    const handleClickOutside = (e) => {
      if (details.open && !details.contains(e.target)) {
        details.removeAttribute('open')
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && details.open) {
        details.removeAttribute('open')
      }
    }
    document.addEventListener('click', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('click', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // Khi click 1 NavLink, đóng menu (NavLink không tự đóng details).
  const closeOnNav = () => {
    detailsRef.current?.removeAttribute('open')
  }

  return (
    <details
      ref={detailsRef}
      className="user-avatar-dropdown group relative [&_summary::-webkit-details-marker]:hidden"
    >
      <summary
        className={cn(
          'flex cursor-pointer list-none items-center gap-2 rounded-full',
          'transition-all duration-200',
          'active:scale-[0.97]',
          variant === 'header'
            ? 'p-1 hover:bg-slate-900/5'
            : 'flex-1 rounded-2xl p-2 hover:bg-slate-900/5',
        )}
        aria-label="Mở menu tài khoản"
      >
        <span
          className={cn(
            'flex shrink-0 items-center justify-center rounded-full bg-eduwell font-bold text-white',
            variant === 'header' ? 'h-8 w-8 text-sm' : 'h-9 w-9 text-sm',
          )}
        >
          {initial}
        </span>
        {variant === 'sidebar' && (
          <div className="min-w-0 flex-1 text-left">
            <div className="truncate text-sm font-semibold text-[var(--color-text)]">
              {user?.fullName ?? 'Người dùng'}
            </div>
            <div className="truncate text-xs text-[var(--color-muted)]">{user?.email}</div>
          </div>
        )}
      </summary>

      <div
        className={cn(
          'absolute z-50 overflow-hidden rounded-2xl bg-white/90 ring-1 ring-black/5',
          'shadow-[0_16px_48px_rgba(0,0,0,0.16)] backdrop-blur-2xl backdrop-saturate-150',
          'animate-slide-down-fade',
          variant === 'header' ? 'right-0 top-full mt-2 w-64' : 'bottom-full left-0 right-0 mb-2',
        )}
        role="menu"
      >
        {/* Header: tên + email + role badge */}
        <div className="border-b border-black/[0.06] p-3.5">
          <div className="truncate text-sm font-semibold text-[var(--color-text)]">
            {user?.fullName ?? 'Người dùng'}
          </div>
          <div className="mt-0.5 flex items-center gap-2">
            <div className="truncate text-xs text-[var(--color-muted)]">{user?.email}</div>
            {roleLabel && (
              <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                {roleLabel}
              </span>
            )}
          </div>
        </div>

        {/* Secondary nav items */}
        {items.length > 0 && (
          <nav className="flex flex-col p-1">
            {items.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  role="menuitem"
                  onClick={closeOnNav}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-[background-color,transform] duration-100 active:scale-[0.98]',
                      isActive
                        ? 'bg-brand-600 text-white'
                        : 'text-[var(--color-text)] hover:bg-slate-900/5',
                    )
                  }
                >
                  {Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>
        )}

        {/* Logout */}
        <div className="border-t border-black/[0.06] p-1">
          <button
            type="button"
            onClick={() => {
              closeOnNav()
              onLogout?.()
            }}
            role="menuitem"
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 transition-[background-color,transform] duration-100 hover:bg-red-50 active:scale-[0.98]"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>
    </details>
  )
}
