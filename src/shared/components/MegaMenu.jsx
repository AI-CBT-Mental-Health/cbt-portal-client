import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

import { cn } from '@/lib/utils'

/**
 * @file MegaMenu — top-nav dropdown xổ sub-items theo hover hoặc click.
 *
 * Dùng cho client top-nav (gom 9 items thành 3 group: Đánh giá / Tư vấn /
 * Học tập). Khác `UserAvatarDropdown` (dùng `<details>` để đồng nhất mobile):
 * ở đây cần hover để mở, click toggle, click ngoài đóng + ESC, nên React state
 * + ref là pattern phù hợp hơn.
 *
 * Tương tác:
 * - Hover vào trigger (`onMouseEnter`) → mở. Rời khỏi cả trigger lẫn panel
 *   (`onMouseLeave` trên container) → đóng sau 120ms để tránh flicker.
 * - Click trigger (`onClick`) → toggle (hỗ trợ touch + keyboard user).
 * - Click vào 1 NavLink con → đóng (NavLink onClick).
 * - Click ngoài / bấm ESC → đóng (useEffect document listeners).
 * - Nhóm được coi là "active" khi URL hiện tại khớp bất kỳ child nào — tô
 *   màu brand để user biết đang ở section đó.
 *
 * @param {object} props
 * @param {{id: string, label: string, icon?: any, children: Array}} props.group
 * @param {string} props.parentPath - path prefix của group (vd '/client') để
 *   check active state bằng `useMatch`.
 */
export function MegaMenu({ group, parentPath }) {
  const [open, setOpen] = useState(false)
  const closeTimerRef = useRef(null)
  const containerRef = useRef(null)
  const location = useLocation()

  // Active khi URL hiện tại khớp 1 trong các child route. So sánh `pathname`
  // trực tiếp thay vì gọi `useMatch` trong loop (vi phạm rules-of-hooks).
  // `child.to` là string cố định (xem ASSESSMENT_GROUP/COUNSELING_GROUP/...
  // ở DashboardShell.jsx), không có param động nên so sánh chuỗi là đủ.
  const isParentActive = location.pathname.startsWith(`${parentPath}/`)
  const hasActiveChild = group.children.some(
    (child) => location.pathname === child.to,
  )
  const groupHighlighted = isParentActive && hasActiveChild
  const Icon = group.icon

  // Click ngoài / ESC đóng. Listener đăng ký luôn (không phụ thuộc `open`) vì
  // chi phí rẻ, và `details` đóng tự nhiên nên không cần check `open`.
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('click', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('click', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    }
  }, [])

  // Hover handlers có delay 120ms khi đóng để tránh flicker khi user di
  // chuột từ trigger vào panel (gap giữa 2 element).
  const handleMouseEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    setOpen(true)
  }
  const handleMouseLeave = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => setOpen(false), 120)
  }

  const handleClick = (e) => {
    // Ngăn document handler đóng ngay lập tức khi user click chính trigger.
    e.stopPropagation()
    setOpen((prev) => !prev)
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        onClick={handleClick}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          'flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200',
          groupHighlighted || open
            ? 'bg-eduwell text-white shadow-glow-brand'
            : 'text-[var(--color-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]',
        )}
      >
        {Icon ? <Icon className="h-4 w-4" /> : null}
        <span className="whitespace-nowrap">{group.label}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={group.label}
          className="absolute left-0 top-full z-50 mt-2 min-w-[260px] animate-slide-down-fade overflow-hidden rounded-xl border border-[var(--color-border)] bg-white p-2 shadow-2xl"
        >
          <nav className="flex flex-col">
            {group.children.map((child) => {
              const ChildIcon = child.icon
              return (
                <NavLink
                  key={child.to}
                  to={child.to}
                  end
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={({ isActive: childActive }) =>
                    cn(
                      'flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                      childActive
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-[var(--color-text)] hover:bg-[var(--color-surface-2)]',
                    )
                  }
                >
                  {ChildIcon ? (
                    <ChildIcon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-muted)]" />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{child.label}</div>
                    {child.description && (
                      <div className="mt-0.5 line-clamp-2 text-xs text-[var(--color-muted)]">
                        {child.description}
                      </div>
                    )}
                  </div>
                </NavLink>
              )
            })}
          </nav>
        </div>
      )}
    </div>
  )
}
