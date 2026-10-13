import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

import { PUBLIC_NAV_ITEMS } from './top-nav.constants'

import { cn } from '@/lib/utils'


export function TopNav({ variant = 'editorial' }) {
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
          : 'border-b border-slate-200 bg-white/95 text-slate-900 backdrop-blur-md',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <img
            src="/images/header-logo.png"
            alt="MIND"
            className="h-32 py-2 w-auto"
            width="146"
            height="36"
          />
        </Link>

        <nav className="hidden flex-1 items-center gap-1 md:flex">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative px-3 py-2 text-[14px] font-medium transition-colors duration-200',
                  isActive
                    ? isGlass
                      ? 'text-white'
                      : 'text-slate-900'
                    : isGlass
                      ? 'text-white/80 hover:text-white'
                      : 'text-slate-500 hover:text-slate-900',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive && !isGlass && (
                    <span className="absolute -bottom-[17px] left-1/2 h-px w-6 -translate-x-1/2 bg-slate-900" />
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
          {isGlass ? (
            <>
              <Link
                to="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="cbt-btn-pill text-sm"
              >
                Đăng ký
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-[14px] font-medium text-slate-700 transition-colors hover:text-slate-900"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 border-b-2 border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
              >
                Bắt đầu →
              </Link>
            </>
          )}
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
              ? 'text-slate-900 hover:bg-slate-100'
              : 'text-slate-900 hover:bg-white/40',
        )}
      >
        <Menu className="h-5 w-5" />
        <X className="hidden h-5 w-5" />
      </summary>
      <div className="absolute left-0 right-0 top-16 z-50 border-b border-slate-200 bg-white/95 p-4 shadow-2xl backdrop-blur-md">
        <nav className="flex flex-col gap-1">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'border-b border-slate-200 px-3 py-2.5 text-[15px] font-medium transition-colors',
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-600 hover:text-slate-900',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="mt-2 flex items-center gap-3 px-3">
            <Link
              to="/login"
              className="text-[14px] font-medium text-slate-700 hover:text-slate-900"
            >
              Đăng nhập
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 border-b-2 border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900"
            >
              Bắt đầu →
            </Link>
          </div>
        </nav>
      </div>
    </details>
  )
}
