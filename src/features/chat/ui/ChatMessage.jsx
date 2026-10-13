/**
 * @file ChatMessage — 1 message bubble trong ChatThread.
 *
 * Phase 11 redesign (10/2026):
 *  - Bubble gradient mới: own (gradient brand), other (white/glass)
 *  - Avatar nhỏ bên cạnh bubble (other messages)
 *  - Read receipt đẹp: ✓ (sent) / ✓✓ (read) với màu
 *  - Encrypted badge có icon lock + subtle gradient
 *  - Animation fade-up cho message mới
 *  - Time format smart: HH:mm, "vừa xong", "Hôm qua HH:mm"
 *  - SystemMessage: pill đẹp hơn với gradient + glow
 *
 * Phase 8: nếu message có ciphertext (E2E) → dùng `decryptedBody` do
 * ChatThread truyền vào, ngược lại hiển thị "[Không giải mã được]".
 * Plaintext message vẫn dùng `body`.
 *
 * Phase 10: nếu `message.kind === 'system'` → render pill centered.
 */
import { memo } from 'react'
import { Link } from 'react-router-dom'
import { format, isToday, isYesterday } from 'date-fns'
import {
  BookOpen,
  Check,
  CheckCheck,
  FileQuestion,
  GraduationCap,
  Lock,
  Sparkles,
} from 'lucide-react'

import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {object} props.message
 * @param {boolean} props.isOwn
 * @param {string|null} [props.decryptedBody]
 * @param {string} [props.otherAlias] - alias của người gửi (other) để hiện avatar initials
 */
export const ChatMessage = memo(function ChatMessage({
  message,
  isOwn,
  decryptedBody,
  otherAlias = 'BN',
}) {
  if (message.kind === 'system') {
    return <SystemMessage message={message} />
  }
  const isEncrypted = !!(message.ciphertext && message.nonce)
  const bodyText = isEncrypted
    ? (decryptedBody ?? '[Không giải mã được]')
    : message.body
  const time = formatSmart(message.createdAt)
  const read = !!message.readAt

  const otherInitials = (otherAlias || 'BN').slice(0, 2).toUpperCase()

  return (
    <div
      className={cn(
        'group flex animate-fade-in-up gap-2 px-1',
        isOwn ? 'justify-end' : 'justify-start',
      )}
      data-testid="chat-message"
    >
      {/* Avatar cho other */}
      {!isOwn && (
        <div className="flex h-8 w-8 shrink-0 items-end">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-slate-200 to-slate-300 text-[10px] font-bold text-slate-700 shadow-sm ring-2 ring-white">
            {otherInitials}
          </div>
        </div>
      )}

      <div className={cn('flex max-w-[70%] flex-col gap-1', isOwn && 'items-end')}>
        {/* Sender label for other (optional, only first message in cluster) */}
        {!isOwn && message.senderRole === 'therapist' && (
          <span className="ml-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
            TVV
          </span>
        )}

        <div
          className={cn(
            'relative break-words rounded-2xl px-4 py-2.5 text-sm shadow-sm transition-shadow hover:shadow-md',
            isOwn
              ? 'rounded-br-md bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand-500/20'
              : 'rounded-bl-md border border-slate-200/60 bg-white text-slate-900 shadow-slate-900/5',
          )}
        >
          {/* Encrypted badge */}
          {isEncrypted && (
            <div
              className={cn(
                'mb-1.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide',
                isOwn ? 'text-white/80' : 'text-emerald-600',
              )}
              title="Tin nhắn mã hoá đầu cuối"
            >
              <Lock className="h-2.5 w-2.5" />
              <span>Mã hoá</span>
            </div>
          )}

          <div className="whitespace-pre-wrap leading-relaxed">{bodyText}</div>

          {/* Tail / meta */}
          <div
            className={cn(
              'mt-1 flex items-center gap-1 text-[10px]',
              isOwn ? 'text-white/80' : 'text-slate-400',
            )}
          >
            <span>{time}</span>
            {isOwn && (
              <span
                aria-label={read ? 'Đã đọc' : 'Đã gửi'}
                title={read ? 'Đã đọc' : 'Đã gửi'}
                className={cn('transition-colors', read && 'text-emerald-300')}
              >
                {read ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
})

/**
 * Smart time format: "HH:mm" hôm nay, "Hôm qua HH:mm", "15/10 HH:mm".
 */
function formatSmart(iso) {
  const d = new Date(iso)
  if (isToday(d)) return format(d, 'HH:mm')
  if (isYesterday(d)) return `Hôm qua ${format(d, 'HH:mm')}`
  return format(d, 'dd/MM HH:mm')
}

/**
 * SystemMessage — pill centered với icon + glow. Render khi counselor vừa
 * giao khoá học/quiz trong session chat.
 */
function SystemMessage({ message }) {
  const isQuiz = message.subKind === 'quiz'
  const Icon = isQuiz ? FileQuestion : BookOpen
  const label = isQuiz ? 'Quiz đã giao' : 'Khoá học đã giao'
  const time = format(new Date(message.createdAt), 'HH:mm')
  const linkTarget =
    message.linkTarget ||
    (isQuiz ? '/client/quizzes' : '/client/curriculum')
  const linkLabel = message.body || (isQuiz ? 'Mở quiz' : 'Mở khoá học')

  return (
    <div
      className="my-4 flex animate-fade-in-up justify-center px-4"
      data-testid="chat-system-message"
    >
      <Link
        to={linkTarget}
        className={cn(
          'group relative flex max-w-md items-center gap-3 overflow-hidden rounded-2xl border border-brand-200/60 px-3 py-2 shadow-sm transition-all',
          'bg-gradient-to-r from-brand-50/90 via-white to-secondary-50/90',
          'hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-glow-brand',
        )}
        title={message.body || 'Bấm để mở'}
      >
        {/* Glow blob */}
        <div className="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full bg-brand-200/40 blur-xl transition-opacity group-hover:opacity-100" />

        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand">
          <Icon className="h-5 w-5" />
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-700">
            <GraduationCap className="h-3 w-3" />
            {label}
            <span className="ml-1 inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-px text-[9px] font-semibold text-emerald-700">
              <Sparkles className="h-2.5 w-2.5" />
              MỚI
            </span>
          </div>
          <div className="truncate text-sm font-semibold text-[var(--color-text)]">
            {linkLabel}
          </div>
        </div>
        <span className="relative shrink-0 text-[10px] font-medium tabular-nums text-[var(--color-muted)]">
          {time}
        </span>
      </Link>
    </div>
  )
}
