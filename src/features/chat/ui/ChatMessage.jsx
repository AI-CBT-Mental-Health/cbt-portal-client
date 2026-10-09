/**
 * @file ChatMessage — 1 message bubble trong ChatThread.
 *
 * Phase 8: nếu message có ciphertext (E2E) và parent đã decrypt thành công
 * → hiển thị `decryptedBody` (do ChatThread truyền vào). Nếu không decrypt
 * được → hiển thị "[Không giải mã được]". Plaintext message vẫn dùng `body`.
 *
 * Phase 10: nếu `message.kind === 'system'` → render bubble centered với icon
 * (anchor link trỏ tới curriculum/quiz). Đây là feedback sau khi counselor
 * giao bài ngay trong session chat.
 */
import { memo } from 'react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { BookOpen, FileQuestion, GraduationCap, Lock } from 'lucide-react'

import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {object} props.message
 * @param {boolean} props.isOwn
 * @param {string|null} [props.decryptedBody]
 */
export const ChatMessage = memo(function ChatMessage({ message, isOwn, decryptedBody }) {
  const time = format(new Date(message.createdAt), 'HH:mm')
  if (message.kind === 'system') {
    return <SystemMessage message={message} />
  }
  const isEncrypted = !!(message.ciphertext && message.nonce)
  const bodyText = isEncrypted
    ? (decryptedBody ?? '[Không giải mã được]')
    : message.body
  return (
    <div className={cn('flex', isOwn ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[70%] rounded-lg px-3 py-2',
          isOwn ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-900',
        )}
      >
        {isEncrypted && (
          <div
            className={cn(
              'mb-1 flex items-center gap-1 text-xs',
              isOwn ? 'text-blue-100' : 'text-gray-500',
            )}
            title="Tin nhắn mã hoá đầu cuối"
          >
            <Lock size={12} />
            <span>Đã mã hoá</span>
          </div>
        )}
        <div className="whitespace-pre-wrap break-words text-sm">{bodyText}</div>
        <div
          className={cn(
            'mt-1 flex items-center gap-1 text-xs',
            isOwn ? 'text-blue-100' : 'text-gray-500',
          )}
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

/**
 * SystemMessage — bubble centered với icon, hiển thị feedback "đã giao khoá
 * học/quiz" trong chat. Không phải message thật — chỉ là 1 record trong cùng
 * `allMessages` array để dedupe/sort dễ. Client thấy anchor link dẫn tới
 * trang curriculum/quiz để xem chi tiết.
 */
function SystemMessage({ message }) {
  const Icon = message.subKind === 'quiz' ? FileQuestion : BookOpen
  const label =
    message.subKind === 'quiz' ? 'Quiz đã giao' : 'Khoá học đã giao'
  const time = format(new Date(message.createdAt), 'HH:mm')
  // Anchor target: nếu kind=curriculum, link tới /client/curriculum; nếu quiz,
  // link tới /client/quizzes (cả hai đều là trang quản lý của client).
  const linkTarget =
    message.linkTarget ||
    (message.subKind === 'quiz' ? '/client/quizzes' : '/client/curriculum')
  const linkLabel = message.body || (message.subKind === 'quiz' ? 'Mở quiz' : 'Mở khoá học')

  return (
    <div className="my-3 flex justify-center" data-testid="chat-system-message">
      <Link
        to={linkTarget}
        className="group flex max-w-md items-center gap-3 rounded-full border border-brand-200 bg-gradient-to-r from-brand-50/80 to-white px-4 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-glow-brand"
        title={message.body || 'Bấm để mở'}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-eduwell text-white shadow-glow-brand">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700">
            <GraduationCap className="h-3 w-3" />
            {label}
          </div>
          <div className="truncate text-sm font-medium text-[var(--color-text)]">
            {linkLabel}
          </div>
        </div>
        <span className="shrink-0 text-[10px] text-[var(--color-muted)]">{time}</span>
      </Link>
    </div>
  )
}
