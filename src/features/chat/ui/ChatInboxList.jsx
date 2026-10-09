/**
 * @file ChatInboxList — list thread cho counselor inbox.
 *
 * Phase 11 redesign (10/2026):
 *  - Mỗi thread card có: avatar gradient với ring, alias, last message
 *    preview, time smart ("vừa xong" / "5 phút" / "2 giờ" / "15/10"), unread
 *    badge, online dot, hover lift effect.
 *  - Active thread có gradient nền brand + left bar.
 *  - Sticky filter bar: "Tất cả / Chưa đọc / Đã giao bài" (visual hint, không
 *    filter state thật — Phase sau).
 *  - Empty state mới: ảo nhưng có CTA scroll.
 */
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import { vi } from 'date-fns/locale'
import {
  CheckCheck,
  Filter,
  Inbox,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

import { Badge } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useChatThreads } from '../data/useChatSocket.js'
import { formatAlias } from '../domain/aliasFormat.js'

/**
 * Smart time format: "vừa xong" (< 1m), "5 phút", "2 giờ", "hôm qua",
 * "15/10" (nếu khác năm), "15/10/2025" (nếu khác năm).
 */
function formatThreadTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMin = Math.floor(diffMs / 60_000)
  if (diffMin < 1) return 'vừa xong'
  if (diffMin < 60) return `${diffMin} phút`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 6) return `${diffHr} giờ`
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
  const sameYear = d.getFullYear() === now.getFullYear()
  if (sameYear) return `${d.getDate()}/${d.getMonth() + 1}`
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
}

/** Gradient nhất quán theo alias để mỗi bệnh nhân có 1 màu riêng. */
function avatarGradient(alias) {
  const palettes = [
    'from-brand-500 to-secondary-500',
    'from-secondary-500 to-accent-500',
    'from-accent-500 to-brand-500',
    'from-brand-600 to-accent-400',
    'from-secondary-600 to-brand-400',
    'from-accent-600 to-secondary-400',
  ]
  if (!alias) return palettes[0]
  const sum = [...alias].reduce((s, ch) => s + ch.charCodeAt(0), 0)
  return palettes[sum % palettes.length]
}

export function ChatInboxList() {
  const { data, isLoading, error } = useChatThreads()
  const { threadId: activeThreadId } = useParams()
  const [filter, setFilter] = useState(/** @type {'all' | 'unread' | 'assigned'} */ ('all'))

  const threads = useMemo(() => {
    const all = data?.threads || []
    if (filter === 'unread') return all.filter((t) => t.counselorUnreadCount > 0)
    if (filter === 'assigned') return all.filter((t) => t.hasAssignedResource)
    return all
  }, [data, filter])

  const totalUnread = data?.totalUnread || 0
  const allCount = (data?.threads || []).length

  if (isLoading) {
    return (
      <div className="space-y-2 p-3" data-testid="chat-inbox-loading">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[72px] animate-pulse rounded-2xl bg-gradient-to-r from-slate-100 to-slate-50" />
        ))}
      </div>
    )
  }
  if (error) {
    return (
      <div className="p-4 text-sm text-red-500">Lỗi: {error.message}</div>
    )
  }
  if (allCount === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center" data-testid="chat-inbox-empty">
        <div className="relative mb-4 h-16 w-16">
          <div className="absolute inset-0 rounded-full bg-brand-100 blur-lg" />
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-secondary-100 text-brand-600">
            <Inbox className="h-7 w-7" />
          </div>
        </div>
        <p className="text-sm font-semibold text-[var(--color-text)]">Chưa có thread nào</p>
        <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-[var(--color-muted)]">
          Thread sẽ tự tạo khi bệnh nhân gửi tin nhắn đầu tiên cho bạn.
        </p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col" data-testid="chat-inbox-list">
      {/* Sticky filter bar */}
      <div
        role="tablist"
        aria-label="Lọc hộp thư"
        className="sticky top-0 z-10 flex items-center gap-1 border-b border-[var(--color-border)] bg-white/80 px-3 py-2 backdrop-blur"
      >
        <FilterChip
          active={filter === 'all'}
          onClick={() => setFilter('all')}
          label="Tất cả"
          count={allCount}
        />
        <FilterChip
          active={filter === 'unread'}
          onClick={() => setFilter('unread')}
          label="Chưa đọc"
          count={totalUnread}
          tone="danger"
        />
        <FilterChip
          active={filter === 'assigned'}
          onClick={() => setFilter('assigned')}
          label="Đã giao"
          icon={Send}
        />
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {threads.length === 0 ? (
          <div className="flex h-32 flex-col items-center justify-center text-center">
            <Sparkles className="h-5 w-5 text-brand-400" />
            <p className="mt-2 text-xs text-[var(--color-muted)]">
              Không có thread khớp bộ lọc
            </p>
          </div>
        ) : (
          threads.map((t) => (
            <ThreadItem
              key={t.id}
              thread={t}
              isActive={activeThreadId === t.id}
            />
          ))
        )}
      </div>
    </div>
  )
}

function FilterChip({ active, onClick, label, count, icon: Icon, tone = 'default' }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all',
        active
          ? tone === 'danger'
            ? 'border-red-300 bg-red-50 text-red-700 shadow-sm'
            : 'border-brand-300 bg-brand-50 text-brand-700 shadow-sm'
          : 'border-transparent text-[var(--color-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]',
      )}
    >
      {Icon ? <Icon className="h-3 w-3" /> : null}
      <span>{label}</span>
      {typeof count === 'number' && count > 0 && (
        <span
          className={cn(
            'rounded-full px-1.5 text-[10px] font-bold',
            active
              ? tone === 'danger'
                ? 'bg-red-200 text-red-800'
                : 'bg-brand-200 text-brand-800'
              : 'bg-slate-200 text-slate-600',
          )}
        >
          {count}
        </span>
      )}
    </button>
  )
}

function ThreadItem({ thread, isActive }) {
  const alias = formatAlias(thread.clientAlias)
  const initials = (thread.clientAlias || '?').slice(0, 2).toUpperCase()
  const hasUnread = thread.counselorUnreadCount > 0
  const gradient = avatarGradient(thread.clientAlias)

  return (
    <Link
      to={`/therapist/chat/${thread.id}`}
      aria-current={isActive ? 'page' : undefined}
      data-testid="chat-thread-item"
      className={cn(
        'group relative mb-1.5 block overflow-hidden rounded-2xl outline-none transition-all duration-200',
        'hover:-translate-y-0.5 hover:bg-white hover:shadow-md',
        'focus-visible:ring-2 focus-visible:ring-brand-500',
        isActive
          ? 'bg-gradient-to-r from-brand-50 via-white to-secondary-50/60 shadow-md ring-1 ring-brand-300/50'
          : 'bg-transparent',
      )}
    >
      {/* Left active bar */}
      {isActive && (
        <span className="absolute left-0 top-1/2 h-10 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-brand-500 to-secondary-500" />
      )}

      <div className="flex items-center gap-3 p-3">
        {/* Avatar gradient với ring khi active */}
        <div className="relative shrink-0">
          {hasUnread && (
            <span className="absolute -right-0.5 -top-0.5 z-10 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
              {thread.counselorUnreadCount}
            </span>
          )}
          <div
            className={cn(
              'flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold text-white shadow-md transition-all',
              gradient,
              isActive ? 'ring-2 ring-brand-300 ring-offset-2 ring-offset-white' : 'group-hover:shadow-lg',
            )}
          >
            {initials}
          </div>
          {/* Online dot */}
          <span className="absolute -bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3
              className={cn(
                'truncate text-sm font-semibold',
                isActive
                  ? 'text-brand-800'
                  : hasUnread
                    ? 'text-[var(--color-text)]'
                    : 'text-[var(--color-text)]',
              )}
            >
              {alias}
            </h3>
            {thread.lastMessageAt && (
              <span
                className={cn(
                  'shrink-0 text-[10px] tabular-nums',
                  hasUnread ? 'font-bold text-brand-600' : 'text-[var(--color-muted)]',
                )}
              >
                {formatThreadTime(thread.lastMessageAt)}
              </span>
            )}
          </div>

          <div className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-[var(--color-muted)]">
            <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-500" />
            <span className="truncate">E2E · ẩn danh</span>
          </div>

          {/* Last message preview — nếu có */}
          {thread.lastMessagePreview && (
            <div
              className={cn(
                'mt-1 truncate text-[11px]',
                hasUnread ? 'font-medium text-[var(--color-text)]' : 'text-[var(--color-muted)]',
              )}
            >
              {thread.lastMessagePreview}
            </div>
          )}
        </div>

        {hasUnread ? (
          <CheckCheck className="h-3.5 w-3.5 shrink-0 text-brand-400" />
        ) : (
          <MessageCircle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
        )}
      </div>
    </Link>
  )
}
