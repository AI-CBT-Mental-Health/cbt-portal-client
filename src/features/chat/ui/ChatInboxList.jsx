/**
 * @file ChatInboxList — list thread cho cả counselor và client inbox
 * (editorial redesign).
 *
 * Editorial pattern:
 *  - Filter chip "rounded-full bg-brand-50" → EditorialTabBar-style underline.
 *  - Thread card "rounded-2xl hover-lift" + gradient avatar → EditorialRow
 *    divide-y với severity dot cho unread, không hover-lift.
 *  - Avatar: gradient cũ → tone-on-tone với severity color (rose cho unread,
 *    slate cho normal, brand cho active). Vẫn dùng initials.
 *
 * Triết lý: thread list là phần được nhìn thường xuyên nhất. Editorial giúp
 * counselor/client scan nhanh qua nhiều thread mà không bị "quá tải visual" bởi
 * gradient, shadow, hover-lift.
 *
 * Logic NGHIỆP VỤ giữ nguyên:
 *  - formatThreadTime (smart time: "vừa xong" / "5 phút" / "2 giờ" / ...).
 *  - filter 'all' / 'unread' / 'assigned' (assigned chỉ counselor).
 *  - Active thread highlight.
 *  - useChatThreads hook.
 *
 * @param {Object} props
 * @param {'counselor' | 'client' | 'supervisor'} [props.viewpoint='counselor']
 *   - 'counselor': hiển thị client alias + counselorUnreadCount, có tab "Đã giao"
 *   - 'client': hiển thị counselor name + clientUnreadCount, không có "Đã giao"
 *   - 'supervisor': hiển thị client alias + counselorUnreadCount, badge "Giám sát"
 */
import { useMemo, useState } from 'react'

import { useChatThreads } from '../data/useChatSocket.js'
import { formatAlias } from '../domain/aliasFormat.js'

import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { cn } from '@/lib/utils'
import { useActiveThreadStore } from '@/stores/activeThreadStore'


/**
 * Smart time format: "vừa xong" (< 1m), "5 phút", "2 giờ", "hôm nay HH:MM",
 * "15/10" (cùng năm), "15/10/2025" (khác năm).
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

/** Tính số unread tương ứng với viewpoint. */
function unreadCountFor(thread, viewpoint) {
  return viewpoint === 'client' ? thread.clientUnreadCount : thread.counselorUnreadCount
}

export function ChatInboxList({ viewpoint = 'counselor' }) {
  const {
    threads: allThreads,
    totalUnread: serverTotalUnread,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useChatThreads()
  const activeThreadId = useActiveThreadStore((s) => s.activeThread?.threadId)
  const setActiveThread = useActiveThreadStore((s) => s.setActiveThread)
  const [filter, setFilter] = useState(/** @type {'all' | 'unread' | 'assigned'} */ ('all'))

  const isClient = viewpoint === 'client'
  const isSupervisor = viewpoint === 'supervisor'

  const threads = useMemo(() => {
    const all = allThreads || []
    if (filter === 'unread') return all.filter((t) => unreadCountFor(t, viewpoint) > 0)
    // 'assigned' chỉ áp dụng cho counselor (client không giao bài)
    if (filter === 'assigned' && !isClient) return all.filter((t) => t.hasAssignedResource)
    return all
  }, [allThreads, filter, viewpoint, isClient])

  // Total unread cho viewpoint hiện tại.
  //
  // BE trả `totalUnread` (SUM unread_count) — độc lập với phân trang nên vẫn
  // đúng khi chỉ tải 1 trang. Tính client-side chỉ là fallback khi BE chưa
  // trả (hook mock trong test).
  const totalUnread = useMemo(() => {
    if (typeof serverTotalUnread === 'number') return serverTotalUnread
    const all = allThreads || []
    return all.reduce((sum, t) => sum + unreadCountFor(t, viewpoint), 0)
  }, [serverTotalUnread, allThreads, viewpoint])

  const allCount = (allThreads || []).length
  const emptyTitle = isClient
    ? 'Chưa có cuộc trò chuyện'
    : isSupervisor
      ? 'Chưa có kênh giám sát nào'
      : 'Chưa có thread nào'
  const emptyDesc = isClient
    ? 'Bấm "Bắt đầu chat" ở trang AI chat để mở cuộc trò chuyện với bác sĩ của bạn.'
    : isSupervisor
      ? 'Kênh giám sát mở khi client bắt đầu trao đổi trước khi bạn duyệt bác sĩ.'
      : 'Thread sẽ tự tạo khi bệnh nhân gửi tin nhắn đầu tiên cho bạn.'

  if (isLoading) {
    return (
      <div className="space-y-0 divide-y divide-slate-200" data-testid="chat-inbox-loading">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[64px] animate-pulse bg-slate-50" />
        ))}
      </div>
    )
  }
  if (error) {
    return (
      <div className="border-l border-rose-300 bg-rose-50 p-4 text-sm text-rose-700">
        Lỗi: {error.message}
      </div>
    )
  }
  if (allCount === 0) {
    return (
      <div
        className="flex h-full flex-col items-center justify-center p-8 text-center"
        data-testid="chat-inbox-empty"
      >
        <p className="text-[15px] font-medium text-slate-900" style={{ fontFamily: 'var(--font-serif)' }}>
          {emptyTitle}
        </p>
        <p className="mt-2 max-w-[260px] text-[12px] leading-relaxed text-slate-500">
          {emptyDesc}
        </p>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="chat-inbox-list">
      {/* Sticky filter bar — EditorialTabBar-style underline */}
      <div
        role="tablist"
        aria-label="Lọc hộp thư"
        className="sticky top-0 z-10 flex items-baseline gap-4 border-b border-slate-200 bg-white/90 px-4 py-2 backdrop-blur"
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
        />
        {!isClient && !isSupervisor && (
          <FilterChip
            active={filter === 'assigned'}
            onClick={() => setFilter('assigned')}
            label="Đã giao"
          />
        )}
      </div>

      {/* List thread — khung cuộn có phân trang (ScrollView). */}
      <div className="min-h-0 flex-1">
        {threads.length === 0 ? (
          <div className="flex h-32 flex-col items-center justify-center text-center">
            <p className="text-[12px] text-slate-400">Không có thread khớp bộ lọc</p>
          </div>
        ) : (
          <ScrollView
            label="Danh sách cuộc trò chuyện"
            height="100%"
            items={threads}
            onLoadMore={fetchNextPage}
            hasMore={hasNextPage}
            isLoadingMore={isFetchingNextPage}
            renderPage={(pageThreads) => (
              <ol className="divide-y divide-slate-200">
                {pageThreads.map((t) => (
                  <ThreadItem
                    key={t.id}
                    thread={t}
                    isActive={activeThreadId === t.id}
                    viewpoint={viewpoint}
                    onSelect={() =>
                      setActiveThread({
                        threadId: t.id,
                        clientId: t.clientId,
                        clientAlias: t.clientAlias,
                      })
                    }
                  />
                ))}
              </ol>
            )}
          />
        )}
      </div>
    </div>
  )
}

function FilterChip({ active, onClick, label, count }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'relative -mb-px border-b-2 pb-1 text-[12px] font-medium transition',
        active
          ? 'border-slate-900 text-slate-900'
          : 'border-transparent text-slate-400 hover:text-slate-700',
      )}
    >
      {label}
      {typeof count === 'number' && count > 0 && (
        <span
          className={cn(
            'ml-1.5 text-[10px] uppercase tracking-[0.14em] tabular-nums',
            active ? 'text-brand-700' : 'text-slate-400',
          )}
        >
          {count}
        </span>
      )}
    </button>
  )
}

function ThreadItem({ thread, isActive, onSelect, viewpoint }) {
  const isClient = viewpoint === 'client'
  const isSupervisor = viewpoint === 'supervisor'
  // Counselor/Supervisor: hiển thị clientAlias; Client: hiển thị counselor name
  const displayName = isClient
    ? (thread.counselorName || 'Bác sĩ')
    : formatAlias(thread.clientAlias)
  const initials = isClient
    ? (thread.counselorName || 'BS').slice(0, 2).toUpperCase()
    : (thread.clientAlias || '?').slice(0, 2).toUpperCase()
  const unread = unreadCountFor(thread, viewpoint)
  const hasUnread = unread > 0
  /** Thread giám sát — badge khác màu để không lẫn với thread chăm sóc. */
  const isSupervision = thread.kind === 'supervision'

  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={isActive ? 'true' : undefined}
        data-testid="chat-thread-item"
        className={cn(
          'group block w-full text-left px-4 py-3 transition',
          isActive ? 'bg-slate-50' : 'hover:bg-slate-50/60',
        )}
      >
        <div className="flex items-center gap-3">
          {/* Avatar — tone-on-tone, không gradient */}
          <div className="relative shrink-0">
            <div
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full text-[12px] font-medium text-white',
                isActive
                  ? 'bg-slate-900'
                  : hasUnread
                    ? 'bg-rose-500'
                    : 'bg-slate-400',
              )}
            >
              {initials}
            </div>
            {hasUnread && (
              <span
                className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 text-[9px] font-bold text-white"
                aria-label={`${unread} chưa đọc`}
              >
                {unread}
              </span>
            )}
          </div>

          {/* Body */}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span
                className={cn(
                  'truncate text-[14px] font-medium',
                  isActive ? 'text-slate-900' : 'text-slate-700',
                )}
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {displayName}
              </span>
              {thread.lastMessageAt && (
                <span
                  className={cn(
                    'shrink-0 text-[10px] uppercase tracking-[0.14em] tabular-nums',
                    hasUnread ? 'text-brand-700' : 'text-slate-400',
                  )}
                >
                  {formatThreadTime(thread.lastMessageAt)}
                </span>
              )}
            </div>

            {thread.lastMessagePreview && (
              <div
                className={cn(
                  'mt-0.5 truncate text-[12px]',
                  hasUnread ? 'text-slate-700' : 'text-slate-500',
                )}
              >
                {thread.lastMessagePreview}
              </div>
            )}

            {!isClient && thread.hasAssignedResource && (
              <span className="mt-1 inline-block text-[10px] uppercase tracking-[0.14em] text-brand-700">
                · Đã giao bài
              </span>
            )}

            {/* Badge kênh giám sát — chỉ thread `kind='supervision'` */}
            {isSupervision && (
              <span
                className="mt-1 inline-flex items-center gap-1 border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-amber-800"
                data-testid="chat-supervision-badge"
              >
                Kênh giám sát
              </span>
            )}
          </div>
        </div>
      </button>
    </li>
  )
}
