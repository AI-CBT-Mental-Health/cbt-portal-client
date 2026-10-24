/**
 * @file ChatMessage — 1 message bubble trong ChatThread.
 *
 * Phase 16 redesign (10/2026) — Editorial + teal-sage (match design system):
 *  - Own messages: gradient brand bubble (`bg-eduwell` + shadow-glow-brand),
 *    white serif text, time/check ink-white. Bubble bo tròn asymmetric
 *    `rounded-2xl rounded-br-md` (giống Messenger) — không viền.
 *  - Other messages: white bubble + hairline border + `border-l-2 border-brand-200`
 *    accent stripe cho personality. Text Inter, time slate-400.
 *  - Read receipt: CheckCheck emerald-300 (đã đọc) / CheckCheck white-70
 *    (đã gửi) — rõ ràng trên gradient teal.
 *  - Encrypted badge: chỉ chữ "E2E" với dot emerald, không pill gradient
 *  - SystemMessage: EditorialCallout tone=brand với icon box gradient brand,
 *    serif title, "MỚI" badge, footer "Bấm để mở →"
 */
import { format, isToday, isYesterday } from 'date-fns'
import { BookOpen, Check, CheckCheck, FileQuestion, GraduationCap, Sparkles } from 'lucide-react'
import { memo } from 'react'
import { Link } from 'react-router-dom'

import { cn } from '@/lib/utils'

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

  if (isOwn) {
    return (
      <div
        className="group flex animate-fade-in-up flex-col items-end gap-1 px-1"
        data-testid="chat-message"
        data-message-own="true"
      >
        <article
          className="relative max-w-[78%] rounded-2xl rounded-br-md bg-eduwell px-4 py-2.5 text-white shadow-glow-brand"
        >
          {isEncrypted && (
            <div
              className="mb-1 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/80"
              title="Tin nhắn mã hoá đầu cuối"
            >
              <span className="h-1 w-1 rounded-full bg-white/80" />
              <span>E2E</span>
            </div>
          )}

          <div className="whitespace-pre-wrap text-[14.5px] leading-relaxed">
            {bodyText}
          </div>

          <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] text-white/85">
            <span className="tabular-nums">{time}</span>
            <span
              aria-label={read ? 'Đã đọc' : 'Đã gửi'}
              title={read ? 'Đã đọc' : 'Đã gửi'}
              className={cn('inline-flex transition-colors', read ? 'text-emerald-200' : 'text-white/70')}
            >
              {read ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />}
            </span>
          </div>
        </article>
      </div>
    )
  }

  // OTHER (left side)
  const otherInitials = (otherAlias || 'BN').slice(0, 2).toUpperCase()
  return (
    <div
      className="group flex animate-fade-in-up items-start gap-2.5 px-1"
      data-testid="chat-message"
      data-message-own="false"
    >
      <div className="flex w-8 shrink-0 justify-center pt-1">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-eduwell text-[10px] font-semibold text-white shadow-glow-brand ring-2 ring-white">
          {otherInitials}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        {/* Nhãn người gửi — chỉ hiện khi vai trò cần phân biệt.
            Server gửi `client` | `counselor` | `supervisor` (khớp
            `CK_cm_sender_role`). Bản cũ so với `'therapist'` — giá trị không
            tồn tại nên nhãn không bao giờ hiện. */}
        {message.senderRole === 'counselor' && (
          <div
            className="mb-0.5 text-[11px] font-medium text-slate-500"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {otherAlias} <span className="text-[9px] uppercase tracking-[0.18em] text-slate-400">· TVV</span>
          </div>
        )}
        {message.senderRole === 'supervisor' && (
          <div
            className="mb-0.5 text-[11px] font-medium text-slate-500"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {otherAlias} <span className="text-[9px] uppercase tracking-[0.18em] text-brand-700">· Giám sát</span>
          </div>
        )}

        <article className="relative max-w-[78%] rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
          {/* Brand accent stripe on the left */}
          <span
            className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-eduwell"
            aria-hidden
          />

          {isEncrypted && (
            <div
              className="mb-1 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-emerald-700"
              title="Tin nhắn mã hoá đầu cuối"
            >
              <span className="h-1 w-1 rounded-full bg-emerald-500" />
              <span>E2E</span>
            </div>
          )}

          <div className="whitespace-pre-wrap pl-2 text-[14.5px] leading-relaxed text-slate-900">
            {bodyText}
          </div>

          <div className="mt-1 flex items-center gap-1.5 pl-2 text-[10px] text-slate-400 tabular-nums">
            <span>{time}</span>
          </div>
        </article>
      </div>
    </div>
  )
})

function formatSmart(iso) {
  const d = new Date(iso)
  if (isToday(d)) return format(d, 'HH:mm')
  if (isYesterday(d)) return `Hôm qua ${format(d, 'HH:mm')}`
  return format(d, 'dd/MM HH:mm')
}

function SystemMessage({ message }) {
  const isQuiz = message.subKind === 'quiz'
  const Icon = isQuiz ? FileQuestion : BookOpen
  const label = isQuiz ? 'Quiz đã giao' : 'Chương trình giảng dạy đã giao'
  const time = format(new Date(message.createdAt), 'HH:mm')
  const linkTarget =
    message.linkTarget ||
    (isQuiz ? '/client/quizzes' : '/client/curriculum')
  const linkLabel = message.body || (isQuiz ? 'Mở quiz' : 'Mở chương trình giảng dạy')

  return (
    <div
      className="my-5 flex animate-fade-in-up justify-center"
      data-testid="chat-system-message"
    >
      <Link
        to={linkTarget}
        className="group flex w-full max-w-md items-center gap-3 overflow-hidden rounded-2xl border border-brand-200 bg-white px-4 py-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-glow-brand"
        title={message.body || 'Bấm để mở'}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-brand-700">
            <GraduationCap className="h-3 w-3" />
            <span>{label}</span>
            <span className="ml-0.5 inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-px text-emerald-700">
              <Sparkles className="h-2.5 w-2.5" />
              MỚI
            </span>
          </div>
          <div
            className="mt-0.5 truncate text-[15px] font-medium leading-snug text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {linkLabel}
          </div>
        </div>
        <span className="shrink-0 text-[10px] font-medium tabular-nums text-slate-400">
          {time}
        </span>
        <span
          className="shrink-0 text-[11px] font-semibold text-brand-700 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        >
          →
        </span>
      </Link>
    </div>
  )
}
