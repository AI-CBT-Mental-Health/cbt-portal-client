/**
 * ChatMessage — 1 message bubble trong ChatThread.
 */
import { memo } from 'react'
import { format } from 'date-fns'

export const ChatMessage = memo(function ChatMessage({ message, isOwn }) {
  const time = format(new Date(message.createdAt), 'HH:mm')
  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-2`}>
      <div
        className={`max-w-[70%] rounded-lg px-3 py-2 ${
          isOwn ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-900'
        }`}
      >
        <div className="whitespace-pre-wrap break-words text-sm">{message.body}</div>
        <div
          className={`mt-1 text-xs ${isOwn ? 'text-blue-100' : 'text-gray-500'} flex items-center gap-1`}
        >
          <span>{time}</span>
          {isOwn && message.readAt && (
            <span aria-label="Đã đọc" title="Đã đọc">
              ✓✓
            </span>
          )}
        </div>
      </div>
    </div>
  )
})
