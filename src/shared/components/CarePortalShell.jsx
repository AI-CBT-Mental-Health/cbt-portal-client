import { useQuery } from '@tanstack/react-query'
import { Bell, ChevronRight, HeartHandshake, Menu, Search, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { apiFetch } from '@/core/http/httpClient'
import { MegaMenu } from '@/shared/components/MegaMenu'
import { UserAvatarDropdown } from '@/shared/components/UserAvatarDropdown'

const CLIENT_LINKS = [
  { to: '/client/dashboard', label: 'Dành cho bạn' },
  { to: '/client/sessions', label: 'Chương trình của tôi' },
  { to: '/client/articles', label: 'Thư viện tâm lý' },
]
const THERAPIST_LINKS = [
  { to: '/therapist/dashboard', label: 'Tổng quan' },
  { to: '/therapist/courses', label: 'Chương trình điều trị' },
  { to: '/therapist/clients', label: 'Khách hàng' },
  { to: '/therapist/schedule', label: 'Lịch hẹn' },
  { to: '/therapist/chat', label: 'Tin nhắn' },
]

export function CarePortalShell({ role, navGroups = [], secondaryItems = [], user, onLogout }) {
  const location = useLocation()
  const courseMode = /\/(sessions\/courses|clients\/[^/]+\/courses)\//.test(location.pathname)
  const therapist = role === 'therapist'
  const root = therapist ? '/therapist' : '/client'
  const links = therapist ? THERAPIST_LINKS : CLIENT_LINKS
  const navigate = useNavigate()
  const { data: notifications } = useQuery({
    queryKey: ['notifications', 'inbox'],
    queryFn: () => apiFetch('/notifications/inbox'),
    refetchInterval: 30000,
  })
  const unreadCount = (notifications?.items || []).filter((n) => !n.readAt).length
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const searchPrograms = (event) => {
    event.preventDefault()
    navigate(
      `${root}/${therapist ? 'courses' : 'sessions'}${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`,
    )
  }
  return (
    <div
      className={`care-portal flex h-dvh min-w-0 flex-col ${courseMode ? 'care-course-mode' : ''}`}
      data-care-role={role}
    >
      <a href="#care-main" className="care-skip-link">
        Chuyển đến nội dung chính
      </a>
      <div className="care-audience-bar">
        <div className="care-container flex items-center justify-between gap-3">
          <span>
            {therapist ? 'MIND · Không gian chuyên môn' : 'MIND · Chăm sóc sức khỏe tinh thần'}
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={13} aria-hidden="true" /> Riêng tư & an toàn
          </span>
        </div>
      </div>
      <header className="care-header">
        <div className="care-container flex min-h-[76px] items-center gap-5">
          <NavLink to={`${root}/dashboard`} aria-label="MIND — Trang chính" className="shrink-0">
            <img
              src="/images/header-logo.png"
              alt=""
              width="120"
              height="32"
              className="care-portal-logo h-16 w-auto sm:h-[76px]"
            />
          </NavLink>
          {!therapist && (
            <nav className="hidden items-center lg:flex" aria-label="Điều hướng chính">
              {navGroups.map((group) => (
                <MegaMenu key={group.id} group={group} parentPath="/client" />
              ))}
            </nav>
          )}
          {therapist && (
            <span className="care-role-label hidden sm:inline-flex">Dành cho tham vấn viên</span>
          )}
          <form
            role="search"
            onSubmit={searchPrograms}
            className="care-header-search ml-auto hidden md:flex"
          >
            <label htmlFor="care-program-search" className="sr-only">
              Tìm chương trình điều trị
            </label>
            <input
              id="care-program-search"
              type="search"
              placeholder={therapist ? 'Tìm trong kho chương trình…' : 'Bạn muốn chăm sóc điều gì?'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" aria-label="Tìm chương trình">
              <Search size={18} aria-hidden="true" />
            </button>
          </form>
          <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
            <NavLink to={`${root}/notifications`} aria-label="Thông báo" className="care-icon-link">
              <Bell size={20} aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  className="rounded-full bg-rose-600 px-1 text-[10px] font-semibold text-white"
                  aria-label={`${unreadCount} thông báo chưa đọc`}
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>
            <UserAvatarDropdown
              user={user}
              role={role}
              items={secondaryItems}
              onLogout={onLogout}
              variant="header"
            />
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button size="icon" variant="ghost" className="lg:hidden" aria-label="Mở menu">
                  <Menu size={21} />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="overflow-y-auto bg-white p-5">
                <SheetHeader>
                  <SheetTitle>MIND</SheetTitle>
                  <SheetDescription>
                    {therapist ? 'Không gian chuyên môn' : 'Hành trình của bạn'}
                  </SheetDescription>
                </SheetHeader>
                <nav className="mt-6 flex flex-col gap-1" aria-label="Điều hướng di động">
                  {links.map((link) => (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      onClick={() => setOpen(false)}
                      className="care-mobile-link"
                    >
                      {link.label}
                      <ChevronRight size={16} />
                    </NavLink>
                  ))}
                  {navGroups.map((group) => (
                    <div key={group.id} className="mt-4">
                      <p className="mb-2 text-xs font-semibold text-slate-500">{group.label}</p>
                      {group.children.map((link) => (
                        <NavLink
                          key={link.to}
                          to={link.to}
                          onClick={() => setOpen(false)}
                          className="care-mobile-link"
                        >
                          {link.label}
                        </NavLink>
                      ))}
                    </div>
                  ))}
                </nav>
                <Button variant="ghost" className="mt-6 text-rose-700" onClick={onLogout}>
                  Đăng xuất
                </Button>
              </SheetContent>
            </Sheet>
          </div>
        </div>
        <div className="border-t border-slate-200/70">
          <div className="care-container flex items-center justify-between gap-4">
            <nav
              className="care-tabs"
              aria-label={therapist ? 'Điều hướng chuyên môn' : 'Hành trình trị liệu'}
            >
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) => `care-tab${isActive ? ' is-active' : ''}`}
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <NavLink
              to={therapist ? '/therapist/assignments' : '/client/counselors'}
              className="hidden shrink-0 items-center gap-2 text-sm font-semibold text-brand-700 xl:flex"
            >
              <HeartHandshake size={17} aria-hidden="true" />
              {therapist ? 'Tài nguyên thực hành' : 'Tìm người đồng hành'}
            </NavLink>
          </div>
        </div>
      </header>
      <main
        id="care-main"
        tabIndex={-1}
        className="care-main flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        <div className="care-container flex min-h-0 w-full flex-1 flex-col">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
