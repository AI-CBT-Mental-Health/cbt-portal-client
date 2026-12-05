import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, ChevronRight, HeartHandshake, Menu, Search, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { notify } from '@/components/ui/notify'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { apiFetch } from '@/core/http/httpClient'
import { AssistantTrigger } from '@/features/ai/ui/CourseAssistant'
import { notificationTitle } from '@/features/notification-preferences/data/notificationLabels'
import { notificationTarget } from '@/features/notification-preferences/data/notificationTarget'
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
  const courseMode = /\/(sessions\/courses|clients\/[^/]+\/courses)\/[^/]+\/workspace\/?$/.test(
    location.pathname,
  )
  const chatMode = /^\/(client|therapist|supervisor)\/chat(?:\/|$)/.test(location.pathname)
  const therapist = role === 'therapist'
  const root = `/${role}`
  const links = therapist ? THERAPIST_LINKS : CLIENT_LINKS
  const navigate = useNavigate()
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const {
    data: notifications,
    isLoading: notificationsLoading,
    isError: notificationsError,
    refetch: reloadNotifications,
  } = useQuery({
    queryKey: ['notifications', 'inbox'],
    queryFn: () => apiFetch('/notifications/inbox'),
    refetchInterval: 30000,
  })
  const cache = useQueryClient()
  const readNotification = useMutation({
    mutationFn: (id) =>
      apiFetch(
        id
          ? `/notifications/inbox/${encodeURIComponent(id)}/read`
          : '/notifications/inbox/read-all',
        { method: 'POST' },
      ),
    onSuccess: (_data, id) => {
      cache.setQueryData(['notifications', 'inbox'], (previous) =>
        previous
          ? {
              ...previous,
              items: previous.items.map((item) =>
                !id || item.id === id
                  ? { ...item, readAt: item.readAt || new Date().toISOString() }
                  : item,
              ),
            }
          : previous,
      )
      cache.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
    },
    onError: (error) => {
      notify.error(
        error?.response?.data?.message ??
          error?.message ??
          'Chưa lưu được trạng thái đã đọc. Hãy thử lại.',
      )
    },
  })
  const unreadCount = (notifications?.items || []).filter((n) => !n.readAt).length
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const searchPrograms = (event) => {
    event.preventDefault()
    navigate(
      `${root}/${role === 'supervisor' ? 'clients' : therapist ? 'courses' : 'sessions'}${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`,
    )
  }
  return (
    <div
      className={`care-portal flex h-dvh min-w-0 flex-col ${courseMode || chatMode ? 'care-course-mode' : ''} ${chatMode ? 'care-chat-mode' : ''}`}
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
          <NavLink
            to={`${root}/dashboard`}
            aria-label="MIND — Trang chính"
            className="care-logo-frame shrink-0"
          >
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
            <AssistantTrigger />
            <Popover open={notificationsOpen} onOpenChange={setNotificationsOpen}>
              <PopoverTrigger asChild>
                <button type="button" aria-label="Thông báo" className="care-icon-link relative">
                  <Bell size={20} aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span
                      className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white"
                      aria-label={`${unreadCount} thông báo chưa đọc`}
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                sideOffset={10}
                aria-label="Thông báo gần đây"
                className="w-[min(380px,calc(100vw-24px))] gap-0 overflow-hidden rounded-2xl p-0"
              >
                <div className="border-b border-slate-200 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-semibold">Thông báo</h2>
                    <button
                      type="button"
                      className="cursor-pointer text-xs font-semibold text-brand-700 disabled:opacity-50"
                      disabled={!unreadCount || readNotification.isPending}
                      onClick={() => readNotification.mutate(null)}
                    >
                      Đọc tất cả
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{unreadCount} thông báo chưa đọc</p>
                </div>
                <div className="max-h-[min(420px,60dvh)] overflow-y-auto overscroll-contain">
                  {notificationsLoading ? (
                    <p role="status" className="p-5">
                      Đang tải thông báo…
                    </p>
                  ) : notificationsError ? (
                    <div className="space-y-2 p-5">
                      <p role="alert">Không tải được thông báo.</p>
                      <Button variant="outline" size="sm" onClick={() => reloadNotifications()}>
                        Thử lại
                      </Button>
                    </div>
                  ) : notifications?.items?.length ? (
                    <ul className="divide-y divide-slate-100">
                      {notifications.items.slice(0, 6).map((item) => (
                        <li
                          key={item.id}
                          className={`px-4 py-3 ${item.readAt ? '' : 'bg-brand-50/60'}`}
                        >
                          <Link
                            to={notificationTarget(item, root)}
                            className="block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                            onClick={() => {
                              if (!item.readAt) readNotification.mutate(item.id)
                              setNotificationsOpen(false)
                            }}
                          >
                            <p className="flex items-start gap-2 text-sm font-medium">
                              {!item.readAt && (
                                <span
                                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600"
                                  aria-label="Chưa đọc"
                                />
                              )}
                              {notificationTitle(item.eventType)}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {new Date(item.createdAt).toLocaleString('vi-VN')} ·{' '}
                              {item.readAt ? 'Đã đọc' : 'Chưa đọc'}
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="p-6 text-center text-slate-500">Chưa có thông báo mới.</p>
                  )}
                </div>
                <Link
                  to={`${root}/notifications`}
                  onClick={() => setNotificationsOpen(false)}
                  className="border-t border-slate-200 px-4 py-3 text-center text-sm font-semibold text-brand-700 hover:bg-brand-50"
                >
                  Xem tất cả thông báo
                </Link>
              </PopoverContent>
            </Popover>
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
