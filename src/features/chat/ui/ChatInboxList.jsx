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
import { Eye, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { useChatThreads } from '../data/useChatSocket.js'
import { useInboxMessageSearch } from '../data/useInboxMessageSearch.js'
import { matchInboxIdentity } from '../domain/inboxSearch.js'
import { threadClientName, isObserverThread } from '../domain/threadParticipants.js'
import { previewPrefix } from '../domain/threadPreview.js'

import { Alert, Button, Input, Skeleton } from '@/components/ui'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { cn } from '@/lib/utils'
import { useActiveThreadStore } from '@/stores/activeThreadStore'
import { useAuthStore } from '@/stores/authStore'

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

/**
 * Tính số unread tương ứng với viewpoint. Thread quan sát không có unread
 * của người xem — `counselorUnreadCount` ở đó là của bác sĩ phụ trách.
 */
function unreadCountFor(thread, viewpoint) {
  if (isObserverThread(thread)) return 0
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
  const viewerRole = useAuthStore((s) => s.user?.role || null)
  const [filter, setFilter] = useState(/** @type {'all' | 'unread' | 'assigned'} */ ('all'))
  const [search, setSearch] = useState('')
  const [selectedSection, setSelectedSection] = useState(null)
  const supervisorSection =
    selectedSection ||
    (allThreads?.find((thread) => thread.id === activeThreadId)?.kind === 'care'
      ? 'care'
      : 'supervision')

  const isClient = viewpoint === 'client'
  const isSupervisor = viewpoint === 'supervisor'

  const query = search.trim().toLocaleLowerCase('vi')
  const messageSearch = useInboxMessageSearch(allThreads || [], isClient ? query : '')
  const threads = useMemo(() => {
    const all = (allThreads || []).filter(
      (thread) => !isSupervisor || thread.kind === supervisorSection,
    )
    const filtered =
      filter === 'unread'
        ? all.filter((t) => unreadCountFor(t, viewpoint) > 0)
        : filter === 'assigned' && !isClient
          ? all.filter((t) => t.hasAssignedResource)
          : all
    if (!query) return filtered
    return filtered.flatMap((thread) => {
      const matchTypes = matchInboxIdentity(thread, viewpoint, query)
      const messageMatch = messageSearch.matches?.[thread.id]
      if (messageMatch) matchTypes.push('message')
      return matchTypes.length
        ? [{ ...thread, searchMatchTypes: matchTypes, searchMatchMessage: messageMatch }]
        : []
    })
  }, [
    allThreads,
    filter,
    viewpoint,
    isClient,
    isSupervisor,
    supervisorSection,
    query,
    messageSearch.matches,
  ])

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
      <div className="space-y-2 p-3" data-testid="chat-inbox-loading">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
    )
  }
  if (error) {
    return (
      <Alert variant="error" className="m-3 rounded-xl">
        Không tải được hộp thư. Vui lòng thử lại.
      </Alert>
    )
  }
  if (allCount === 0) {
    return (
      <div
        className="flex h-full flex-col items-center justify-center p-8 text-center"
        data-testid="chat-inbox-empty"
      >
        <p className="text-[15px] font-medium text-slate-900">{emptyTitle}</p>
        <p className="mt-2 max-w-[260px] text-[12px] leading-relaxed text-slate-500">{emptyDesc}</p>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="chat-inbox-list">
      {isSupervisor && (
        <>
          <div
            role="group"
            aria-label="Loại hội thoại"
            className="mx-3 mt-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
          >
            {[
              ['supervision', 'Chat riêng'],
              ['care', 'Quan sát điều trị'],
            ].map(([kind, label]) => (
              <Button
                key={kind}
                variant="ghost"
                aria-pressed={supervisorSection === kind}
                className={cn(
                  'h-11 min-w-0 gap-1.5 rounded-lg px-2 text-xs',
                  supervisorSection === kind
                    ? 'bg-white font-semibold text-brand-700 shadow-sm hover:bg-white'
                    : 'text-slate-500',
                )}
                onClick={() => {
                  if (kind === supervisorSection) return
                  setSelectedSection(kind)
                  setFilter('all')
                  setActiveThread(null)
                }}
              >
                {label}
                <span className="tabular-nums text-slate-400">
                  {allThreads.filter((thread) => thread.kind === kind).length}
                </span>
              </Button>
            ))}
          </div>
          <p className="px-4 pb-1 pt-2 text-xs leading-relaxed text-slate-500">
            {supervisorSection === 'care'
              ? 'Theo dõi hội thoại khách hàng và tham vấn viên · Chỉ đọc'
              : 'Trao đổi riêng giữa bạn và khách hàng'}
          </p>
        </>
      )}
      {
        <div className="mx-3 mb-1 mt-2 flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3 text-slate-400 focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/15">
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={
              isClient ? 'Tìm biệt danh, ID hoặc tin nhắn cũ' : 'Tìm biệt danh hoặc @mã định danh'
            }
            aria-label={
              isClient
                ? 'Tìm cuộc trò chuyện theo biệt danh, ID hoặc tin nhắn cũ'
                : 'Tìm cuộc trò chuyện theo biệt danh hoặc @mã định danh'
            }
            className="h-full min-w-0 border-0 bg-transparent px-0 py-0 text-sm shadow-none focus-visible:border-0 focus-visible:ring-0"
          />
        </div>
      }

      {/* Sticky filter bar — EditorialTabBar-style underline */}
      <div
        role="group"
        aria-label="Lọc hộp thư"
        className="sticky top-0 z-10 mx-3 my-2 flex shrink-0 items-center gap-0.5 rounded-full bg-slate-900/[0.05] p-1"
      >
        <FilterChip
          active={filter === 'all'}
          onClick={() => setFilter('all')}
          label="Tất cả"
          count={
            isSupervisor
              ? (allThreads || []).filter((thread) => thread.kind === supervisorSection).length
              : allCount
          }
        />
        {(!isSupervisor || supervisorSection === 'supervision') && (
          <FilterChip
            active={filter === 'unread'}
            onClick={() => setFilter('unread')}
            label="Chưa đọc"
            count={totalUnread}
          />
        )}
        {!isClient && !isSupervisor && (
          <FilterChip
            active={filter === 'assigned'}
            onClick={() => setFilter('assigned')}
            label="Đã giao"
          />
        )}
      </div>

      {query && (
        <div role="status" className="shrink-0 px-4 pb-2 text-[12px] text-slate-500">
          {messageSearch.loading
            ? 'Đang tìm trong tin nhắn cũ…'
            : `${threads.length} cuộc trò chuyện phù hợp`}
          {messageSearch.locked && <p>Mở khóa chat để tìm đầy đủ tin nhắn mã hóa.</p>}
          {messageSearch.failed && <p>Chưa tìm được trong một số hội thoại. Vui lòng thử lại.</p>}
          {hasNextPage && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isFetchingNextPage}
              onClick={() => fetchNextPage()}
            >
              Tải thêm hội thoại để tìm kiếm
            </Button>
          )}
        </div>
      )}

      {/* List thread — khung cuộn có phân trang (ScrollView). */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <ScrollView
          label="Danh sách cuộc trò chuyện"
          height="100%"
          items={threads}
          onLoadMore={fetchNextPage}
          hasMore={hasNextPage}
          isLoadingMore={isFetchingNextPage}
          renderPage={(pageThreads) => (
            <ol className="divide-y divide-slate-900/[0.06]">
              {pageThreads.map((t) => (
                <ThreadItem
                  key={t.id}
                  thread={t}
                  isActive={activeThreadId === t.id}
                  viewpoint={viewpoint}
                  viewerRole={viewerRole}
                  searchMatchTypes={t.searchMatchTypes}
                  searchMatchMessage={t.searchMatchMessage}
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
        {threads.length === 0 && (
          <p className="pointer-events-none absolute inset-x-0 top-0 mt-12 text-center text-[12px] text-slate-400">
            {search.trim()
              ? 'Không tìm thấy cuộc trò chuyện phù hợp'
              : 'Không có thread khớp bộ lọc'}
          </p>
        )}
      </div>
    </div>
  )
}

function FilterChip({ active, onClick, label, count }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'h-7 flex-1 rounded-full px-3 text-[12px]',
        active
          ? 'bg-white font-semibold text-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.1),0_0_0_0.5px_rgba(0,0,0,0.04)] hover:bg-white'
          : 'text-slate-600 hover:bg-slate-900/[0.04] hover:text-slate-900',
      )}
    >
      {label}
      {typeof count === 'number' && count > 0 && (
        <span
          className={cn(
            'ml-1.5 text-[11px] tabular-nums',
            active ? 'text-brand-700' : 'text-slate-400',
          )}
        >
          {count}
        </span>
      )}
    </Button>
  )
}

function ThreadItem({
  thread,
  isActive,
  onSelect,
  viewpoint,
  viewerRole,
  searchMatchTypes = [],
  searchMatchMessage,
}) {
  const isClient = viewpoint === 'client'
  /** Thread giám sát — badge khác màu để không lẫn với thread chăm sóc. */
  const isSupervision = thread.kind === 'supervision'
  /** Supervisor đang xem hội thoại client ↔ bác sĩ (chỉ đọc). */
  const isObserved = isObserverThread(thread)
  // Nhân viên: tên thật của client (fallback alias); Client: tên bác sĩ.
  // Thread giám sát không có bác sĩ nên client thấy "Giám sát viên".
  const clientSideName = isSupervision
    ? thread.supervisorName || 'Giám sát viên'
    : thread.counselorName || 'Bác sĩ'
  const clientSideInitials = isSupervision
    ? 'GS'
    : (thread.counselorName || 'BS').slice(0, 2).toUpperCase()
  const staffSideName = threadClientName(thread)
  const displayName = (isClient ? clientSideName : staffSideName)
    .replace(/\s*\(\s*@[^)]*\)/g, '')
    .trim()
  const initials = isClient
    ? clientSideInitials
    : (thread.clientName || thread.clientAlias || '?').slice(0, 2).toUpperCase()
  const unread = unreadCountFor(thread, viewpoint)
  const hasUnread = unread > 0
  // Prefix "Bạn: " khi tin nhắn cuối do chính người xem gửi.
  const ownPrefix = previewPrefix({
    lastMessageSenderRole: thread.lastMessageSenderRole,
    viewerRole,
  })

  return (
    <li>
      <Button
        variant="ghost"
        onClick={onSelect}
        aria-current={isActive ? 'true' : undefined}
        data-testid="chat-thread-item"
        className={cn(
          'group block h-auto w-full whitespace-normal rounded-none px-4 py-3 text-left font-normal active:scale-[0.99]',
          isActive ? 'bg-brand-600/[0.08] hover:bg-brand-600/[0.1]' : 'hover:bg-slate-900/[0.035]',
        )}
      >
        <div className="flex items-center gap-3">
          {/* Avatar — tone-on-tone, không gradient */}
          <div className="relative shrink-0">
            <div
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full text-[12px] font-medium text-white',
                isActive || hasUnread ? 'bg-brand-600' : 'bg-slate-400',
              )}
            >
              {initials}
            </div>
            {hasUnread && (
              <span
                className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 text-[11px] font-bold text-white"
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
              >
                {displayName}
              </span>
              {thread.lastMessageAt && (
                <span
                  className={cn(
                    'shrink-0 text-[11px] tabular-nums',
                    hasUnread ? 'text-brand-700' : 'text-slate-400',
                  )}
                >
                  {formatThreadTime(thread.lastMessageAt)}
                </span>
              )}
            </div>

            {thread.lastMessagePreview ? (
              <div
                className={cn(
                  'mt-0.5 truncate text-[12px]',
                  hasUnread ? 'text-slate-700' : 'text-slate-500',
                )}
                data-testid="chat-thread-preview"
              >
                {ownPrefix}
                {thread.lastMessagePreview}
              </div>
            ) : (
              <div
                className="mt-0.5 truncate text-[12px] italic text-slate-400"
                data-testid="chat-thread-preview-empty"
              >
                Chưa có tin nhắn
              </div>
            )}

            {searchMatchTypes.map((type) => (
              <span
                key={type}
                className="mt-1 mr-1 inline-block max-w-full truncate rounded-full bg-brand-600/[0.08] px-2 py-0.5 text-[11px] text-brand-700"
                title={type === 'message' ? searchMatchMessage : undefined}
              >
                {type === 'nickname'
                  ? 'Khớp biệt danh'
                  : type === 'id'
                    ? 'Khớp ID'
                    : `Tin nhắn cũ: “${searchMatchMessage?.length > 60 ? `${searchMatchMessage.slice(0, 60)}…` : searchMatchMessage}”`}
              </span>
            ))}

            {!isClient && thread.hasAssignedResource && (
              <span className="mt-1 inline-block text-[11px] text-brand-700">· Đã giao bài</span>
            )}

            {/* Badge kênh giám sát — chỉ thread `kind='supervision'` */}
            {isSupervision && (
              <span
                className="mt-1 inline-flex items-center rounded-full bg-[rgba(255,159,10,0.16)] px-2 py-0.5 text-[11px] font-medium text-[#8a4b00]"
                data-testid="chat-supervision-badge"
              >
                Kênh giám sát
              </span>
            )}

            {/* Thread chăm sóc đang được quan sát — kèm tên bác sĩ phụ trách */}
            {isObserved && (
              <span
                className="mt-1 inline-flex max-w-full items-center gap-1 truncate rounded-full bg-slate-900/[0.06] px-2 py-0.5 text-[11px] font-medium text-slate-600"
                data-testid="chat-observer-badge"
              >
                <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Quan sát · {thread.counselorName || 'Tham vấn viên'}
                </span>
              </span>
            )}
          </div>
        </div>
      </Button>
    </li>
  )
}
