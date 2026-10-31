import { ChevronsUpDown, LogOut } from 'lucide-react'
import { NavLink } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { ROLE_LABELS } from '@/shared/constants/roles'

/**
 * @file UserAvatarDropdown — menu tài khoản gắn với avatar.
 *
 * Dùng chung cho `ClientDashboardShell` và `StaffDashboardShell` để đẩy các
 * mục phụ (hồ sơ, bảo mật, thông báo, xóa tài khoản) ra khỏi nav chính.
 *
 * Dựng trên shadcn `DropdownMenu` (Radix): focus trap, ESC, click ra ngoài và
 * điều hướng bàn phím có sẵn. Menu bung ra từ chính avatar (Radix đặt
 * `transform-origin` theo trigger) để giữ quan hệ không gian nút ↔ menu.
 *
 * @param {object} props
 * @param {object} [props.user] - thông tin user từ authStore (fullName, email)
 * @param {Array<{to: string, label: string, icon?: any}>} props.items - mục phụ
 * @param {string} [props.role] - role key cho badge
 * @param {function} props.onLogout - handler khi bấm Đăng xuất
 * @param {'header'|'sidebar'} [props.variant='header'] - 'header' là avatar tròn
 *   ở topbar; 'sidebar' là thẻ người dùng cuối sidebar staff.
 */
export function UserAvatarDropdown({ user, items = [], role, onLogout, variant = 'header' }) {
  const initial = (user?.fullName ?? 'U').charAt(0).toUpperCase()
  const roleLabel = role ? ROLE_LABELS[role] : null
  const isSidebar = variant === 'sidebar'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          aria-label="Mở menu tài khoản"
          className={cn(
            'gap-2.5 hover:bg-slate-900/5',
            isSidebar
              ? 'h-auto w-full justify-start rounded-2xl p-2 text-left'
              : 'h-10 w-10 rounded-full p-1',
          )}
        >
          <span
            className={cn(
              'flex shrink-0 items-center justify-center rounded-full bg-brand-600 font-semibold text-white',
              isSidebar ? 'h-9 w-9 text-sm' : 'h-8 w-8 text-sm',
            )}
            aria-hidden="true"
          >
            {initial}
          </span>
          {isSidebar && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {user?.fullName ?? 'Người dùng'}
                </span>
                <span className="block truncate text-xs font-normal text-slate-500">
                  {user?.email}
                </span>
              </span>
              <ChevronsUpDown className="text-slate-400" aria-hidden="true" />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={isSidebar ? 'top' : 'bottom'}
        align={isSidebar ? 'start' : 'end'}
        className={cn(
          'rounded-2xl border-0 bg-white/95 p-1.5 shadow-[0_16px_48px_rgba(0,0,0,0.16)] ring-1 ring-black/5 backdrop-blur-xl',
          isSidebar ? 'w-[var(--radix-dropdown-menu-trigger-width)]' : 'w-64',
        )}
      >
        <DropdownMenuLabel className="px-2.5 py-2 font-normal">
          <span className="block truncate text-sm font-semibold text-slate-900">
            {user?.fullName ?? 'Người dùng'}
          </span>
          <span className="mt-0.5 flex items-center gap-2">
            <span className="truncate text-xs text-slate-500">{user?.email}</span>
            {roleLabel && (
              <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                {roleLabel}
              </span>
            )}
          </span>
        </DropdownMenuLabel>

        {items.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {items.map((item) => {
                const Icon = item.icon
                return (
                  <DropdownMenuItem
                    key={item.to}
                    asChild
                    className="min-h-9 rounded-xl px-2.5 font-medium"
                  >
                    <NavLink to={item.to}>
                      {Icon ? <Icon aria-hidden="true" /> : null}
                      <span>{item.label}</span>
                    </NavLink>
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuGroup>
          </>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => onLogout?.()}
          className="min-h-9 rounded-xl px-2.5 font-medium text-red-600 focus:bg-red-50 focus:text-red-700"
        >
          <LogOut aria-hidden="true" />
          <span>Đăng xuất</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
