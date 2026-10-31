import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'

import { PUBLIC_NAV_ITEMS } from './top-nav.constants'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Public top navigation.
 *
 * Apple-style material: a translucent, blurred bar that lets content scroll
 * underneath instead of an opaque strip. `variant="glass"` is the light-on-dark
 * version used over a hero image; it only becomes a material once scrolled.
 */
export function TopNav({ variant = 'editorial' }) {
  const isGlass = variant === 'glass'
  const [isScrolled, setIsScrolled] = useState(false)
  const { pathname } = useLocation()
  // The menu is open only for the path it was opened on, so navigating always
  // dismisses it (the user got where they wanted) without a state-sync effect.
  const [menuOpenOn, setMenuOpenOn] = useState(null)
  const isMenuOpen = menuOpenOn === pathname
  const setIsMenuOpen = (next) => {
    const open = typeof next === 'function' ? next(isMenuOpen) : next
    setMenuOpenOn(open ? pathname : null)
  }

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!isMenuOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpenOn(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isMenuOpen])

  const overHero = isGlass && !isScrolled && !isMenuOpen

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-200',
        overHero
          ? 'border-transparent bg-transparent text-white'
          : 'border-slate-200/70 bg-white/80 text-slate-900 backdrop-blur-xl backdrop-saturate-150 supports-[not(backdrop-filter:blur(1px))]:bg-white',
        isScrolled && !overHero && 'shadow-[0_1px_0_rgba(0,0,0,0.06)]',
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center" aria-label="MIND — Trang chủ">
          <img
            src="/images/header-logo.png"
            alt=""
            className="h-8 w-auto"
            width="120"
            height="32"
          />
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden flex-1 items-center gap-1 md:flex">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-3 py-1.5 text-sm font-medium transition-[color,background-color,transform] duration-150 active:scale-[0.97]',
                  overHero
                    ? isActive
                      ? 'bg-white/15 text-white'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                    : isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-1 md:flex">
          <Link
            to="/login"
            className={cn(
              'rounded-full px-3.5 py-1.5 text-sm font-medium transition-[color,background-color,transform] duration-150 active:scale-[0.97]',
              overHero
                ? 'text-white hover:bg-white/10'
                : 'text-slate-700 hover:bg-slate-900/5 hover:text-slate-900',
            )}
          >
            Đăng nhập
          </Link>
          <Link to="/register" className="cbt-btn-pill !min-h-9 !px-4 !py-1.5 !text-sm">
            Bắt đầu
          </Link>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className={cn(
            'ml-auto h-10 w-10 rounded-full active:scale-95 md:hidden [&_svg]:size-5',
            overHero ? 'text-white hover:bg-white/10' : 'text-slate-900 hover:bg-slate-900/5',
          )}
          aria-expanded={isMenuOpen}
          aria-controls="public-mobile-menu"
          aria-label={isMenuOpen ? 'Đóng menu' : 'Mở menu'}
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {isMenuOpen && <MobileMenu />}
    </header>
  )
}

function MobileMenu() {
  return (
    <div
      id="public-mobile-menu"
      className="animate-slide-down-fade border-t border-slate-200/70 bg-white/95 px-4 pb-5 pt-3 backdrop-blur-xl md:hidden"
    >
      <nav aria-label="Điều hướng chính" className="flex flex-col">
        {PUBLIC_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center rounded-xl px-3 text-base font-medium transition-colors active:bg-slate-900/5',
                isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-800',
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-300 text-sm font-semibold text-slate-800 transition-transform active:scale-[0.97]"
        >
          Đăng nhập
        </Link>
        <Link to="/register" className="cbt-btn-pill !text-sm">
          Bắt đầu
        </Link>
      </div>
    </div>
  )
}
