/**
 * ChatInboxList — list thread cho counselor inbox.
 */
import { Link } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import { vi } from 'date-fns/locale'

import { formatAlias } from '../domain/aliasFormat.js'
import { useChatThreads } from '../data/useChatSocket.js'

export function ChatInboxList() {
  const { data, isLoading, error } = useChatThreads()

  if (isLoading) {
    return <div className="p-4 text-sm text-gray-500">Đang tải...</div>
  }
  if (error) {
    return <div className="p-4 text-sm text-red-500">Lỗi: {error.message}</div>
  }

  const threads = data?.threads || []

  if (threads.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-gray-500">
        Chưa có thread nào. Thread sẽ tự động tạo khi client gửi tin nhắn đầu tiên.
      </div>
    )
  }

  return (
    <div className="divide-y">
      {threads.map((t) => (
        <Link
          key={t.id}
          to={`/therapist/chat/${t.id}`}
          className="block px-4 py-3 hover:bg-gray-50"
          data-testid="chat-thread-item"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-medium text-gray-900">
                  {formatAlias(t.clientAlias)}
                </h3>
                {t.counselorUnreadCount > 0 && (
                  <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">
                    {t.counselorUnreadCount}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-gray-500">
                {t.lastMessageAt
                  ? `Tin nhắn cuối: ${formatDistanceToNow(new Date(t.lastMessageAt), {
                      addSuffix: true,
                      locale: vi,
                    })}`
                  : 'Chưa có tin nhắn'}
              </p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}
