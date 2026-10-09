/**
 * @file ChatInboxList — list thread cho counselor inbox (Shadcn-styled).
 *
 * Hiển thị:
 *  - Số thread + tổng unread
 *  - Card mỗi thread với:
 *    + Avatar tròn gradient lấy chữ cái đầu của alias
 *    + Alias + thời gian "tin nhắn cuối"
 *    + Unread badge (nếu > 0)
 *    + Active state khi thread đang mở (so với URL)
 *
 * Mỗi card là NavLink tới /therapist/chat/:threadId nên bấm là navigate ngay,
 * không cần modal hay bước trung gian — đúng nguyên tắc "một bác sĩ → nhiều
 * bệnh nhân, chuyển thread trong 1 click".
 */
import { Link, useParams } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import { vi } from 'date-fns/locale'
import { Inbox, MessageCircle, ShieldCheck } from 'lucide-react'

import { Badge, Card, CardContent } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useChatThreads } from '../data/useChatSocket.js'
import { formatAlias } from '../domain/aliasFormat.js'

export function ChatInboxList() {
  const { data, isLoading, error } = useChatThreads()
  const { threadId: activeThreadId } = useParams()

  if (isLoading) {
    return (
      <div className="space-y-2 p-3" data-testid="chat-inbox-loading">
        {[0, 1, 2].map((i) => (
          <div key={i} className="cbt-skeleton h-16 rounded-xl" />
        ))}
      </div>
    )
  }
  if (error) {
    return (
      <div className="p-4 text-sm text-red-500">Lỗi: {error.message}</div>
    )
  }

  const threads = data?.threads || []
  const totalUnread = data?.totalUnread || 0

  if (threads.length === 0) {
    return (
      <div className="p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <MessageCircle className="h-5 w-5" />
        </div>
        <p className="text-sm font-semibold">Chưa có thread nào</p>
        <p className="mt-1 text-xs text-[var(--color-muted)]">
          Thread sẽ tự tạo khi bệnh nhân gửi tin nhắn đầu tiên.
        </p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      {/* Stats header */}
      <div className="flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface-2)] px-4 py-2.5">
        <div className="flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
          <Inbox className="h-3.5 w-3.5" />
          <span className="font-medium">{threads.length} cuộc trò chuyện</span>
        </div>
        {totalUnread > 0 && (
          <Badge variant="destructive" className="px-2 py-0 text-[10px]">
            {totalUnread} chưa đọc
          </Badge>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {threads.map((t) => {
          const isActive = activeThreadId === t.id
          const alias = formatAlias(t.clientAlias)
          const initials = (t.clientAlias || '?').slice(0, 2).toUpperCase()
          return (
            <Link
              key={t.id}
              to={`/therapist/chat/${t.id}`}
              aria-current={isActive ? 'page' : undefined}
              data-testid="chat-thread-item"
              className={cn(
                'mb-1.5 block rounded-xl outline-none transition-all',
                'hover:bg-[var(--color-surface-2)]',
                'focus-visible:ring-2 focus-visible:ring-brand-500',
                isActive && 'bg-eduwell/10 ring-1 ring-brand-500/40',
              )}
            >
              <Card className={cn('border-0 shadow-none', isActive && 'bg-transparent')}>
                <CardContent className="flex items-center gap-3 p-3">
                  {/* Avatar gradient */}
                  <div
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                      'bg-eduwell text-sm font-bold text-white shadow-glow-brand',
                    )}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className={cn(
                          'truncate text-sm font-semibold',
                          isActive ? 'text-brand-700' : 'text-[var(--color-text)]',
                        )}
                      >
                        {alias}
                      </h3>
                      {t.lastMessageAt && (
                        <span className="shrink-0 text-[10px] text-[var(--color-muted)]">
                          {formatDistanceToNow(new Date(t.lastMessageAt), {
                            addSuffix: false,
                            locale: vi,
                          })}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--color-muted)]">
                      <ShieldCheck className="h-3 w-3" />
                      <span className="truncate">E2E · ẩn danh</span>
                    </div>
                  </div>
                  {t.counselorUnreadCount > 0 && (
                    <span
                      className="ml-1 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white"
                      data-testid="chat-unread-badge"
                    >
                      {t.counselorUnreadCount}
                    </span>
                  )}
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
