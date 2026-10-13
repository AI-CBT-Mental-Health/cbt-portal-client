/**
 * @file ChatThread — full chat UI: message list + input + connection status.
 *
 * Phase 11 redesign (10/2026):
 *  - Container nền gradient subtle (slate-50 → white) thay vì solid
 *  - Day separator pill: "Hôm nay", "Hôm qua", "15/10/2026"
 *  - Group consecutive messages từ cùng sender (avatar chỉ ở first)
 *  - Auto-scroll smooth
 *  - Input area glass với gradient border khi focus, send button gradient brand
 *  - Connection status pill với icon dot
 *  - Typing indicator 3 dots animation
 *
 * Gộp:
 *  - useChatHistory (REST initial load)
 *  - useChatSocket (WebSocket live)
 *  - useE2EChat (Phase 8: encrypt/decrypt layer)
 *  - merge history + live, dedupe by id, sort by createdAt
 *  - auto-scroll to bottom khi có message mới
 *  - input textarea + Enter to send, Shift+Enter newline
 *  - typing indicator
 *  - read receipt
 *  - mark read khi vào thread
 */
import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
  AlertCircle,
  CheckCheck,
  ChevronUp,
  Lock,
  Paperclip,
  Send,
  Smile,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { format, isToday, isYesterday } from 'date-fns'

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

/**
 * Group messages theo ngày. Trả về array các group: { day, items: [...] }.
 * Mỗi group còn được nhóm con theo sender để không lặp avatar liên tục.
 */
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

  // Auto-scroll to bottom khi có message mới. Cũng handle user scroll up → show
  // "Jump to latest" button.
  useEffect(() => {
    if (!listRef.current) return
    const el = listRef.current
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    // Nếu đang ở gần đáy (< 200px) → tự động scroll xuống. Nếu đang scroll
    // lên xem lịch sử → không ép scroll, hiện nút "Jump to latest".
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
      // Force scroll to bottom after sending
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
    <div className="flex h-full min-h-0 flex-col bg-gradient-to-b from-slate-50/60 via-white to-white">
      {/* Message list */}
      <div
        ref={listRef}
        onScroll={handleScroll}
        className="relative min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6"
        data-testid="chat-message-list"
      >
        {historyLoading && allMessages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-sm text-slate-500">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
              <span>Đang tải hội thoại…</span>
            </div>
          </div>
        ) : allMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-secondary-100 text-brand-600 shadow-inner">
              <Sparkles className="h-8 w-8" />
            </div>
            <h3 className="text-base font-bold text-[var(--color-text)]">Bắt đầu cuộc trò chuyện</h3>
            <p className="mt-1 max-w-xs text-sm text-[var(--color-muted)]">
              Gửi tin nhắn đầu tiên — toàn bộ nội dung được mã hoá đầu cuối giữa
              bạn và bệnh nhân.
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-4">
            {messageGroups.map((group, gi) => (
              <div key={gi} className="space-y-3">
                <DaySeparator label={formatDayLabel(group.day)} />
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
              </div>
            ))}

            {/* Typing indicator */}
            {otherTyping && <TypingIndicator otherAlias={otherAlias} />}
          </div>
        )}

        {/* Jump-to-latest floating button */}
        {showJumpButton && (
          <button
            type="button"
            onClick={() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })}
            className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 shadow-lg transition-all hover:border-brand-400 hover:shadow-glow-brand"
            data-testid="chat-jump-latest"
          >
            <ChevronUp className="h-3 w-3 rotate-180" />
            Tin nhắn mới
          </button>
        )}
      </div>

      {/* Input area */}
      <div
        className="border-t border-slate-200/80 bg-white/80 px-3 py-3 backdrop-blur sm:px-6"
        data-testid="chat-input-area"
      >
        <div className="mx-auto max-w-3xl">
          {/* Status row */}
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2">
              <ConnectionPill connected={connected} />
              {encryptionBadge && (
                <span
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700"
                  data-testid="chat-encryption-badge"
                >
                  <Lock className="h-3 w-3" />
                  Mã hoá E2E
                </span>
              )}
            </div>
            {inputExceedsWarn && (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700"
                data-testid="chat-length-warn"
              >
                <AlertCircle className="h-3 w-3" />
                {input.length}/{MAX_MESSAGE_BODY_LENGTH}
              </span>
            )}
          </div>

          {/* Composer */}
          <div
            className={cn(
              'group flex items-end gap-2 rounded-2xl border bg-white p-2 transition-all',
              'focus-within:border-brand-400 focus-within:shadow-glow-brand',
              'border-slate-200 shadow-sm',
            )}
          >
            <button
              type="button"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-brand-600"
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
              placeholder="Nhập tin nhắn… (Enter để gửi, Shift+Enter xuống dòng)"
              disabled={!connected}
              maxLength={MAX_MESSAGE_BODY_LENGTH}
              className="min-h-[40px] max-h-32 flex-1 resize-none border-0 bg-transparent px-2 py-2 text-sm leading-relaxed text-slate-900 outline-none placeholder:text-slate-400 disabled:bg-slate-50"
              rows={1}
              data-testid="chat-input"
            />

            <button
              type="button"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-amber-500 sm:flex"
              title="Emoji (sắp ra mắt)"
              aria-label="Emoji"
            >
              <Smile className="h-4 w-4" />
            </button>

            <button
              onClick={handleSend}
              disabled={!canSend}
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all',
                canSend
                  ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-glow-brand hover:shadow-lg active:scale-95'
                  : 'cursor-not-allowed bg-slate-200 text-slate-400',
              )}
              data-testid="chat-send-button"
              title="Gửi (Enter)"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>

          {/* Helper hint */}
          <p className="mt-1.5 text-center text-[10px] text-slate-400">
            <Lock className="inline h-2.5 w-2.5 align-text-top" />
            {' '}Tin nhắn của bạn được mã hoá đầu cuối — chỉ bệnh nhân mới đọc được.
          </p>
        </div>
      </div>
    </div>
  )
}

function DaySeparator({ label }) {
  return (
    <div className="my-2 flex items-center gap-3 px-1">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
      <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 shadow-sm">
        {label}
      </span>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
    </div>
  )
}

function ConnectionPill({ connected }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold',
        connected
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-red-50 text-red-600',
      )}
      data-testid="chat-connection-status"
    >
      {connected ? (
        <>
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Đã kết nối
        </>
      ) : (
        <>
          <WifiOff className="h-3 w-3" />
          Mất kết nối — đang thử lại
        </>
      )}
    </span>
  )
}

function TypingIndicator({ otherAlias }) {
  return (
    <div className="flex animate-fade-in-up items-end gap-2 px-1" data-testid="chat-typing-indicator">
      <div className="flex h-8 w-8 items-end">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-slate-200 to-slate-300 text-[10px] font-bold text-slate-700 shadow-sm ring-2 ring-white">
          {(otherAlias || 'BN').slice(0, 2).toUpperCase()}
        </div>
      </div>
      <div className="rounded-2xl rounded-bl-md border border-slate-200/60 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-1.5">
          <Dot delay="0s" />
          <Dot delay="0.2s" />
          <Dot delay="0.4s" />
        </div>
      </div>
      <span className="text-[10px] text-slate-400">{otherAlias} đang nhập…</span>
    </div>
  )
}

function Dot({ delay }) {
  return (
    <span
      className="h-1.5 w-1.5 rounded-full bg-slate-400"
      style={{
        animation: 'chat-dot 1.2s infinite',
        animationDelay: delay,
      }}
    />
  )
}
