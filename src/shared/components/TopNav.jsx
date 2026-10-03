import { useEffect, useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { Heart, Menu, X } from 'lucide-react'

import { cn } from '@/lib/utils'

/**
 * @file TopNav — header với scroll-color swap (573 EduWell pattern) +
 * gradient logo + animated mobile menu.
 *
 * - `variant="eduwell"`: white header, gradient CTA (public pages)
 * - `variant="glass"`: dark glass header (staff dashboards)
 */

export const PUBLIC_NAV_ITEMS = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/about', label: 'Giới thiệu' },
  { to: '/counselors', label: 'Tham vấn viên' },
  { to: '/articles', label: 'Bài viết' },
  { to: '/contact', label: 'Liên hệ' },
]

export function TopNav({ variant = 'eduwell' }) {
  const isGlass = variant === 'glass'
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 50)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-all duration-300 ease-out',
        isGlass
          ? isScrolled
            ? 'border-b border-white/10 bg-[rgba(15,23,42,0.85)] text-white backdrop-blur-xl shadow-lg'
            : 'border-b border-transparent bg-transparent text-white'
          : isScrolled
            ? 'border-b border-[var(--color-border)] bg-white/95 text-[var(--color-text)] shadow-md backdrop-blur-md'
            : 'border-b border-transparent bg-white/70 text-[var(--color-text)] backdrop-blur-sm',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <span
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-glow-brand',
              'bg-eduwell',
            )}
          >
            <Heart className="h-4 w-4" fill="currentColor" />
          </span>
          <span className="cbt-logo text-xl">CBT Portal</span>
        </Link>

        <nav className="hidden flex-1 items-center gap-1 md:flex">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative rounded-md px-3 py-2 text-sm font-medium transition-colors duration-200',
                  isActive
                    ? isGlass
                      ? 'text-white'
                      : 'text-brand-700'
                    : isGlass
                      ? 'text-white/80 hover:text-white'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-text)]',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive && !isGlass && (
                    <span className="absolute -bottom-0.5 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-eduwell" />
                  )}
                  {isActive && isGlass && (
                    <span className="absolute -bottom-0.5 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-emerald-400" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <Link
            to="/login"
            className={cn(
              'rounded-full px-4 py-2 text-sm font-medium transition-colors',
              isGlass
                ? 'text-white/90 hover:bg-white/10'
                : 'text-[var(--color-text)] hover:bg-[var(--color-surface-2)]',
            )}
          >
            Đăng nhập
          </Link>
          <Link
            to="/register"
            className="cbt-btn-pill text-sm"
          >
            Đăng ký
          </Link>
        </div>

        <MobileMenu variant={variant} isScrolled={isScrolled} />
      </div>
    </header>
  )
}

function MobileMenu({ variant, isScrolled }) {
  const isGlass = variant === 'glass'
  return (
    <details className="ml-auto md:hidden [&_summary::-webkit-details-marker]:hidden">
      <summary
        className={cn(
          'flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-md transition-colors',
          isGlass
            ? 'text-white hover:bg-white/10'
            : isScrolled
              ? 'text-[var(--color-text)] hover:bg-[var(--color-surface-2)]'
              : 'text-[var(--color-text)] hover:bg-white/40',
        )}
      >
        <Menu className="h-5 w-5" />
        <X className="hidden h-5 w-5" />
      </summary>
      <div className="absolute left-0 right-0 top-16 z-50 animate-slide-down-fade border-b border-[var(--color-border)] bg-white/95 p-4 shadow-2xl backdrop-blur-md">
        <nav className="flex flex-col gap-1">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-[var(--color-text)] hover:bg-[var(--color-surface-2)]',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="my-2 h-px bg-[var(--color-border)]" />
          <Link
            to="/login"
            className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-[var(--color-surface-2)]"
          >
            Đăng nhập
          </Link>
          <Link to="/register" className="cbt-btn-pill mt-1 w-full text-sm">
            Đăng ký
          </Link>
        </nav>
      </div>
    </details>
  )
}
