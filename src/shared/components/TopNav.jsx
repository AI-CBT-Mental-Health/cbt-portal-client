import { NavLink, Link } from 'react-router-dom'

import { cn } from '@/lib/utils'

/**
 * @file TopNav — header 9-item cho public pages. SINGLE SOURCE OF TRUTH
 * thay cho 6 duplicate headers trong public/*.html. Fix bug "Liên hệ thiếu
 * items" vĩnh viễn.
 *
 * Phase 2 sẽ port marketing pages dùng component này.
 */

export const PUBLIC_NAV_ITEMS = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/about', label: 'Giới thiệu' },
  { to: '/counselors', label: 'Tham vấn viên' },
  { to: '/articles', label: 'Bài viết' },
  { to: '/contact', label: 'Liên hệ' },
]

/**
 * @param {{ variant?: 'eduwell' | 'glass' }} props
 */
export function TopNav({ variant = 'eduwell' }) {
  const isGlass = variant === 'glass'
  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b backdrop-blur-md',
        isGlass
          ? 'border-[var(--color-border)] bg-[rgba(15,23,42,0.6)] text-white'
          : 'border-[var(--color-border)] bg-white/95 text-[var(--color-text)]',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <span className="text-xl">🧠</span>
          <span>CBT Portal</span>
        </Link>
        <nav className="hidden flex-1 items-center gap-1 md:flex">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? isGlass
                      ? 'bg-white/10 text-white'
                      : 'bg-[var(--color-brand-50)] text-[var(--color-brand-700)]'
                    : isGlass
                      ? 'text-white/80 hover:bg-white/10 hover:text-white'
                      : 'text-[var(--color-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 md:flex">
          <Link
            to="/login"
            className="rounded-md px-3 py-2 text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-2)]"
          >
            Đăng nhập
          </Link>
          <Link
            to="/register"
            className="rounded-md bg-[var(--gradient-eduwell)] px-4 py-2 text-sm font-medium text-white shadow-sm hover:opacity-90"
          >
            Đăng ký
          </Link>
        </div>
        <MobileMenu variant={variant} />
      </div>
    </header>
  )
}

function MobileMenu({ variant }) {
  const isGlass = variant === 'glass'
  return (
    <details className="ml-auto md:hidden">
      <summary
        className={cn(
          'cursor-pointer list-none rounded-md px-3 py-2 text-sm font-medium',
          isGlass ? 'text-white hover:bg-white/10' : 'text-[var(--color-text)] hover:bg-[var(--color-surface-2)]',
        )}
      >
        Menu
      </summary>
      <div className="absolute left-0 right-0 mt-1 border-b bg-white p-4 shadow-lg">
        <nav className="flex flex-col gap-1">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'rounded-md px-3 py-2 text-sm font-medium',
                  isActive
                    ? 'bg-[var(--color-brand-50)] text-[var(--color-brand-700)]'
                    : 'text-[var(--color-text)] hover:bg-[var(--color-surface-2)]',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="my-2 h-px bg-[var(--color-border)]" />
          <Link to="/login" className="rounded-md px-3 py-2 text-sm font-medium hover:bg-[var(--color-surface-2)]">
            Đăng nhập
          </Link>
          <Link
            to="/register"
            className="rounded-md bg-[var(--gradient-eduwell)] px-3 py-2 text-center text-sm font-medium text-white"
          >
            Đăng ký
          </Link>
        </nav>
      </div>
    </details>
  )
}