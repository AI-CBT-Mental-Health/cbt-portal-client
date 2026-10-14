/**
 * @file ChatThread — full chat UI: message list + input + connection status.
 *
 * Phase 16 redesign (10/2026) — Editorial + teal-sage (match design system
 * used by CounselorChatInboxPage / TherapistDashboardPage):
 *  - Message list: nền white với subtle brand-tinted gradient wash
 *    (gradient-hero-wash, 6% opacity — KHÔNG phải solid gradient), để
 *    bubble nổi bật nhưng vẫn có warmth.
 *  - Day separator: EditorialSection ruler-line — số ngày tabular + hairline
 *    hai bên, label uppercase.
 *  - Composer: gọn với bg-surface-2 hover:bg-white, brand-tinted focus ring,
 *    send button dùng `Button variant="brand"` (gradient teal-sage + glow).
 *  - Connection + encryption status: EditorialCallout tone emerald cho online,
 *    tone slate cho typing/encryption.
 *  - Auto-scroll smooth + jump-to-latest pill.
 *  - Typing indicator: 3 chấm brand color, italic serif label.
 */
import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
  AlertCircle,
  ChevronUp,
  Lock,
  Paperclip,
  Send,
  Smile,
  WifiOff,
} from 'lucide-react'
import { format, isToday, isYesterday } from 'date-fns'

import { Button } from '@/components/ui'
import { ChatMessage } from './ChatMessage.jsx'
import {
  useChatHistory,
  useChatSocket,
  useMarkThreadRead,
} from '../data/useChatSocket.js'
import { useE2EChat, decryptIncomingMessage } from '../data/useE2EChat.js'
import { useChatThread } from '../data/useChatSocket.js'
import { useSystemEvents } from '../data/useSystemEvents.js'
import {
  validateMessageBody,
  MAX_MESSAGE_BODY_LENGTH,
  MESSAGE_LENGTH_WARN_THRESHOLD,
} from '../domain/messageValidator.js'
import { cn } from '@/lib/utils'
import { formatAlias } from '../domain/aliasFormat.js'

function groupMessagesByDay(messages) {
  const groups = []
  let currentDay = null
  for (const m of messages) {
    const d = new Date(m.createdAt)
    const dayKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    if (dayKey !== currentDay) {
      groups.push({ day: d, items: [m] })
      currentDay = dayKey
    } else {
      groups[groups.length - 1].items.push(m)
    }
  }
  return groups
}

function formatDayLabel(d) {
  if (isToday(d)) return 'Hôm nay'
  if (isYesterday(d)) return 'Hôm qua'
  return format(d, 'EEEE, dd/MM/yyyy')
}

function dayNumber(d) {
  return format(d, 'dd')
}

export function ChatThread({ threadId, currentUserId, authToken, localSystemMessages = [] }) {
  const [input, setInput] = useState('')
  const [showJumpButton, setShowJumpButton] = useState(false)
  const listRef = useRef(/** @type {HTMLDivElement|null} */ (null))
  const inputRef = useRef(/** @type {HTMLTextAreaElement|null} */ (null))

  const { data: thread } = useChatThread(threadId)
  const { data: history, isLoading: historyLoading } = useChatHistory(threadId)
  const { data: systemEvents } = useSystemEvents(threadId)
  const { connected, liveMessages, sendMessage, sendEncryptedMessage, markRead, emitTyping, otherTyping, socket } =
    useChatSocket(threadId, currentUserId, authToken)
  const { strategy, send: sendE2E } = useE2EChat(thread, currentUserId, socket, connected)
  const markReadMut = useMarkThreadRead()

  // Merge history + live + local + persisted system messages, dedupe by id.
  const allMessages = useMemo(() => {
    const map = new Map()
    for (const m of history?.messages || []) map.set(m.id, m)
    for (const m of liveMessages) map.set(m.id, m)
    for (const m of localSystemMessages) map.set(m.id, m)
    for (const ev of systemEvents || []) {
      map.set(ev.id, {
        id: ev.id,
        senderId: 'system',
        senderRole: 'system',
        kind: 'system',
        subKind: ev.kind,
        body: ev.kind === 'quiz' ? `Đã giao quiz: ${ev.title}` : `Đã giao khoá học: ${ev.title}`,
        linkTarget: ev.linkTarget,
        createdAt: ev.createdAt,
      })
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    )
  }, [history, liveMessages, localSystemMessages, systemEvents])

  // Decrypt tất cả messages có ciphertext.
  const decryptedBodies = useMemo(() => {
    const out = new Map()
    for (const m of allMessages) {
      if (m.ciphertext && m.nonce) {
        const plain = decryptIncomingMessage(m, strategy, currentUserId)
        if (plain != null) out.set(m.id, plain)
      }
    }
    return out
  }, [allMessages, strategy, currentUserId])

  // Auto-scroll to bottom khi có message mới.
  useEffect(() => {
    if (!listRef.current) return
    const el = listRef.current
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    if (distanceFromBottom < 200) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
      setShowJumpButton(false)
    } else {
      setShowJumpButton(true)
    }
    if (connected && allMessages.length > 0) {
      markRead()
      markReadMut.mutate({ threadId })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allMessages.length, connected, threadId])

  // Track scroll để toggle jump button
  const handleScroll = useCallback(() => {
    if (!listRef.current) return
    const el = listRef.current
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    setShowJumpButton(distanceFromBottom > 300)
  }, [])

  const handleSend = useCallback(() => {
    const validation = validateMessageBody(input)
    if (!validation.valid) {
      alert(validation.error)
      return
    }
    const clientMessageId = crypto.randomUUID()
    let sent
    if (strategy.kind === 'encrypted') {
      sent = sendE2E(input.trim(), clientMessageId)
    } else {
      sent = sendMessage(input.trim(), clientMessageId)
    }
    if (sent) {
      setInput('')
      emitTyping('stop')
      requestAnimationFrame(() => {
        if (listRef.current) {
          listRef.current.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
        }
      })
    }
  }, [input, sendMessage, sendE2E, emitTyping, strategy])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleInputChange = (e) => {
    setInput(e.target.value)
    if (e.target.value.length > 0) {
      emitTyping('start')
    } else {
      emitTyping('stop')
    }
  }

  const messageGroups = useMemo(() => groupMessagesByDay(allMessages), [allMessages])
  const otherAlias = thread?.clientAlias
    ? formatAlias(thread.clientAlias)
    : 'Bệnh nhân'
  const encryptionBadge = strategy.kind === 'encrypted'
  const canSend = connected && input.trim().length > 0
  const inputExceedsWarn = input.length > MESSAGE_LENGTH_WARN_THRESHOLD

  return (
    <div
      className="flex h-full min-h-0 flex-col"
      style={{ background: 'var(--gradient-hero-wash)' }}
    >
      {/* Message list */}
      <div
        ref={listRef}
        onScroll={handleScroll}
        className="relative min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-5"
        data-testid="chat-message-list"
      >
        {historyLoading && allMessages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-sm text-slate-500">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
              <span
                className="text-[15px] italic text-slate-500"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Đang mở hội thoại…
              </span>
            </div>
          </div>
        ) : allMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            {/* Editorial empty — quote glyph + serif heading */}
            <div
              className="mb-4 text-[64px] font-medium leading-none text-brand-200"
              style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}
              aria-hidden
            >
              &ldquo;
            </div>
            <h3
              className="text-[28px] font-medium leading-tight tracking-[-0.015em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Bắt đầu{' '}
              <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
                câu chuyện
              </em>
              .
            </h3>
            <p
              className="mt-3 max-w-md text-[14px] leading-relaxed text-slate-600"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Gửi tin nhắn đầu tiên — toàn bộ nội dung sẽ được mã hoá đầu cuối
              giữa bạn và bệnh nhân, không ai khác đọc được.
            </p>
            <div className="mt-6 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
              <span className="h-px w-8 bg-slate-300" />
              <span>Nhấn Enter để gửi</span>
              <span className="h-px w-8 bg-slate-300" />
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-2xl space-y-8">
            {messageGroups.map((group, gi) => (
              <section key={gi} className="space-y-4">
                <DaySeparator day={group.day} label={formatDayLabel(group.day)} />
                {group.items.map((m, idx) => {
                  const prev = group.items[idx - 1]
                  const isOwn = m.senderId === currentUserId
                  const showAlias =
                    !isOwn &&
                    (!prev || prev.senderId !== m.senderId || m.kind === 'system')
                  return (
                    <div key={m.id} className="space-y-2">
                      <ChatMessage
                        message={m}
                        isOwn={isOwn}
                        decryptedBody={decryptedBodies.get(m.id)}
                        otherAlias={showAlias ? otherAlias : undefined}
                      />
                    </div>
                  )
                })}
              </section>
            ))}

            {/* Typing indicator */}
            {otherTyping && <TypingIndicator otherAlias={otherAlias} />}
          </div>
        )}

        {/* Jump-to-latest pill — brand teal */}
        {showJumpButton && (
          <button
            type="button"
            onClick={() =>
              listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
            }
            className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-brand-700 shadow-glow-brand transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-glow-brand-hover"
            data-testid="chat-jump-latest"
          >
            <ChevronUp className="h-3 w-3" />
            Tin nhắn mới
          </button>
        )}
      </div>

      {/* Input area — white with hairline, brand send button */}
      <div
        className="border-t border-slate-200 bg-white px-3 py-2.5 sm:px-6 sm:py-3"
        data-testid="chat-input-area"
      >
        <div className="mx-auto max-w-2xl">
          {/* Status row — compact eyebrow + brand badges (single row) */}
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.16em]">
            <div className="flex items-center gap-2.5 text-slate-500">
              <ConnectionPill connected={connected} />
              {encryptionBadge && (
                <span
                  className="hidden items-center gap-1 text-emerald-700 sm:inline-flex"
                  data-testid="chat-encryption-badge"
                >
                  <Lock className="h-2.5 w-2.5" />
                  E2E
                </span>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              {inputExceedsWarn && (
                <span
                  className="inline-flex items-center gap-1 text-amber-700"
                  data-testid="chat-length-warn"
                >
                  <AlertCircle className="h-2.5 w-2.5" />
                  {input.length}/{MAX_MESSAGE_BODY_LENGTH}
                </span>
              )}
            </div>
          </div>

          {/* Composer — compact rounded-xl */}
          <div
            className={cn(
              'group flex items-end gap-1.5 rounded-xl border bg-surface-2 p-1.5 transition-all',
              'hover:bg-white',
              'focus-within:bg-white focus-within:border-brand-400 focus-within:shadow-glow-brand',
              'border-slate-200',
            )}
          >
            <button
              type="button"
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-brand-700 sm:flex"
              title="Đính kèm (sắp ra mắt)"
              aria-label="Đính kèm"
            >
              <Paperclip className="h-4 w-4" />
            </button>

            <textarea
              ref={inputRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onBlur={() => emitTyping('stop')}
              placeholder="Nhập tin nhắn… (Enter để gửi)"
              disabled={!connected}
              maxLength={MAX_MESSAGE_BODY_LENGTH}
              className="min-h-[36px] max-h-28 flex-1 resize-none border-0 bg-transparent px-2 py-1.5 text-sm leading-relaxed text-slate-900 outline-none placeholder:text-slate-400"
              rows={1}
              data-testid="chat-input"
            />

            <button
              type="button"
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-amber-500 sm:flex"
              title="Emoji (sắp ra mắt)"
              aria-label="Emoji"
            >
              <Smile className="h-4 w-4" />
            </button>

            <Button
              onClick={handleSend}
              disabled={!canSend}
              variant="brand"
              size="icon"
              className={cn(
                'h-8 w-8 shrink-0 rounded-lg',
                !canSend && 'opacity-50',
              )}
              title="Gửi (Enter)"
              data-testid="chat-send-button"
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function DaySeparator({ day, label }) {
  const num = dayNumber(day)
  return (
    <div className="my-2 flex items-center gap-4 px-1" data-testid="chat-day-separator">
      <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400 tabular-nums">
        Ngày {num}
      </span>
      <span className="h-px flex-1 bg-slate-200" />
      <span
        className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        {label}
      </span>
      <span className="h-px flex-1 bg-slate-200" />
    </div>
  )
}

function ConnectionPill({ connected }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5',
        connected ? 'text-emerald-700' : 'text-rose-600',
      )}
      data-testid="chat-connection-status"
    >
      {connected ? (
        <>
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span>Đã kết nối</span>
        </>
      ) : (
        <>
          <WifiOff className="h-3 w-3" />
          <span>Mất kết nối · đang thử lại</span>
        </>
      )}
    </span>
  )
}

function TypingIndicator({ otherAlias }) {
  return (
    <div
      className="flex animate-fade-in-up items-end gap-2 px-1"
      data-testid="chat-typing-indicator"
    >
      <div className="flex h-8 w-8 shrink-0 items-end">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-eduwell text-[10px] font-semibold text-white shadow-glow-brand ring-2 ring-white">
          {(otherAlias || 'BN').slice(0, 2).toUpperCase()}
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-1.5">
          <Dot delay="0s" />
          <Dot delay="0.2s" />
          <Dot delay="0.4s" />
        </div>
        <span
          className="text-[11px] italic text-slate-500"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {otherAlias} đang viết…
        </span>
      </div>
    </div>
  )
}

function Dot({ delay }) {
  return (
    <span
      className="h-1.5 w-1.5 rounded-full bg-brand-500"
      style={{
        animation: 'chat-dot 1.2s infinite',
        animationDelay: delay,
      }}
    />
  )
}
