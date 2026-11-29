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
import { format, isToday, isYesterday } from 'date-fns'
import { AlertCircle, ChevronUp, Eye, KeyRound, Lock, Send, ShieldAlert } from 'lucide-react'
import { useState, useEffect, useRef, useMemo, useCallback } from 'react'

import { useChatHistory, useChatSocket, useMarkThreadRead } from '../data/useChatSocket.js'
import { useChatThread } from '../data/useChatSocket.js'
import { useE2EChat, decryptIncomingMessage, fetchMyWrap } from '../data/useE2EChat.js'
import { useE2EKeyStatus } from '../data/useE2EKeyStatus.js'
import { useSystemEvents } from '../data/useSystemEvents.js'
import {
  validateMessageBody,
  MAX_MESSAGE_BODY_LENGTH,
  MESSAGE_LENGTH_WARN_THRESHOLD,
} from '../domain/messageValidator.js'
import { resolveSystemEventLink } from '../domain/systemEventLink.js'
import {
  threadClientName,
  isObserverThread,
  peerDisplayName,
  senderDisplayName,
} from '../domain/threadParticipants.js'
import { encryptVoice, encodeVoiceMessage } from '../domain/voiceMessage'

import { ChatKeyDialog } from './ChatKeyDialog.jsx'
import { ChatMediaPicker } from './ChatMediaPicker'
import { ChatMessage } from './ChatMessage.jsx'
import { ChatUnlockGate } from './ChatUnlockGate.jsx'
import { EscrowDisclosureGate } from './EscrowDisclosureGate.jsx'
import { VoiceRecorder } from './VoiceRecorder'

import { Button, Textarea } from '@/components/ui'
import { httpClient } from '@/core/http/httpClient'
import { ContextAssistant } from '@/features/ai/ui/ContextAssistant'
import { useAuthStore } from '@/stores/authStore.js'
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

export function ChatThread({
  threadId,
  currentUserId,
  authToken,
  localSystemMessages = [],
  readOnlyOverride = false,
  learningRoom = false,
}) {
  const [input, setInput] = useState('')
  const [showJumpButton, setShowJumpButton] = useState(false)
  const [keyDialogOpen, setKeyDialogOpen] = useState(false)
  const listRef = useRef(/** @type {HTMLDivElement|null} */ (null))
  const inputRef = useRef(/** @type {HTMLTextAreaElement|null} */ (null))
  const assistantRef = useRef(null)

  const { data: threadData } = useChatThread(threadId)
  const isLearningRoom = learningRoom || threadData?.encryptionMode === 'plaintext'
  const thread = useMemo(
    () =>
      isLearningRoom ? { ...threadData, id: threadId, encryptionMode: 'plaintext' } : threadData,
    [threadData, threadId, isLearningRoom],
  )
  const readOnly = readOnlyOverride || isObserverThread(thread)
  const { data: history, isLoading: historyLoading } = useChatHistory(threadId)
  const { data: systemEvents } = useSystemEvents(threadId)
  const {
    connected,
    liveMessages,
    sendMessage,
    sendEncryptedMessage,
    markRead,
    emitTyping,
    otherTyping,
    socket,
    peerReadAt,
  } = useChatSocket(threadId, currentUserId, authToken)
  const {
    strategy,
    send: sendE2E,
    refreshStrategy,
  } = useE2EChat(thread, currentUserId, socket, connected)
  const { state: keyStatus, refresh: refreshKeyStatus } = useE2EKeyStatus(
    isLearningRoom ? null : currentUserId,
  )
  const markReadMut = useMarkThreadRead()
  const viewerRole = useAuthStore((s) => s.user?.role || null)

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
        body: ev.title?.startsWith('Khách hàng đã hủy:')
          ? ev.title
          : ev.kind === 'quiz'
            ? `Đã giao quiz: ${ev.title}`
            : `Đã giao chương trình điều trị: ${ev.title}`,
        linkTarget: ev.linkTarget,
        createdAt: ev.createdAt,
      })
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    )
  }, [history, liveMessages, localSystemMessages, systemEvents])

  // Wrap CK của người gọi, theo message id.
  //
  // Lịch sử đã kèm `wrap` sẵn từ server (`GET /chat/threads/:id/messages`) →
  // suy ra trực tiếp bằng memo (không cần effect).
  //
  // Tin đến LIVE qua socket chỉ có wrap của chính người gửi → người nhận
  // phải gọi `GET /chat/messages/:id/wraps` để lấy wrap của mình; các wrap
  // tải được này mới lưu vào state.
  const [fetchedWraps, setFetchedWraps] = useState(() => new Map())

  // Gộp wrap đã biết (từ history) và wrap đã tải (live).
  const wrapsByMessageId = useMemo(() => {
    const merged = new Map(fetchedWraps)
    for (const m of history?.messages || []) {
      if (m.wrap) merged.set(m.id, m.wrap)
    }
    return merged
  }, [fetchedWraps, history?.messages])

  // Tin mã hoá chưa có wrap → tải wrap của chính mình (403 nếu không được).
  const pendingWrapIds = useMemo(() => {
    const ids = []
    for (const m of allMessages) {
      if (!m.ciphertext || !m.nonce) continue
      if (m.wrap) continue
      if (wrapsByMessageId.has(m.id)) continue
      ids.push(m.id)
    }
    return ids
  }, [allMessages, wrapsByMessageId])

  useEffect(() => {
    if (pendingWrapIds.length === 0) return
    let cancelled = false
    Promise.all(
      pendingWrapIds.map(async (id) => {
        const wrap = await fetchMyWrap(id)
        return [id, wrap]
      }),
    ).then((entries) => {
      if (cancelled) return
      setFetchedWraps((prev) => {
        const next = new Map(prev)
        for (const [id, wrap] of entries) {
          if (wrap) next.set(id, wrap)
        }
        return next
      })
    })
    return () => {
      cancelled = true
    }
  }, [pendingWrapIds])

  // Decrypt tất cả messages có ciphertext.
  const decryptedBodies = useMemo(() => {
    const out = new Map()
    for (const m of allMessages) {
      if (m.ciphertext && m.nonce) {
        const plain = decryptIncomingMessage(m, strategy, currentUserId, wrapsByMessageId.get(m.id))
        if (plain != null) out.set(m.id, plain)
      }
    }
    return out
  }, [allMessages, strategy, currentUserId, wrapsByMessageId])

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
    // Observer chỉ xem: không đánh dấu đã đọc thay cho người trong cuộc.
    // Chỉ đánh dấu khi: tab đang hiển thị + người dùng ở gần đáy danh sách
    // (đang thực sự đọc) — tránh đánh dấu nhầm khi tab ẩn.
    const visible = typeof document === 'undefined' || document.visibilityState === 'visible'
    if (connected && allMessages.length > 0 && !readOnly && visible && distanceFromBottom < 200) {
      markRead()
      markReadMut.mutate({ threadId })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allMessages.length, connected, threadId, readOnly])

  // Track scroll để toggle jump button
  const handleScroll = useCallback(() => {
    if (!listRef.current) return
    const el = listRef.current
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    setShowJumpButton(distanceFromBottom > 300)
  }, [])

  const handleSend = useCallback(() => {
    // FAIL-CLOSED: vault đang khoá (hoặc strategy chưa xác định xong) → KHÔNG
    // gửi, tuyệt đối không rơi về plaintext. Người dùng phải mở khoá key
    // trước (cổng mở khoá hiện ngay trong vùng composer).
    if (strategy.kind !== 'encrypted' && strategy.kind !== 'plaintext') return

    const validation = validateMessageBody(input)
    if (!validation.valid) {
      alert(validation.error)
      return
    }
    const clientMessageId = crypto.randomUUID()
    const sent =
      strategy.kind === 'encrypted'
        ? sendE2E(input.trim(), clientMessageId).ok
        : sendMessage(input.trim(), clientMessageId)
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
  // Tên phía bên kia: client thấy bác sĩ/giám sát viên, nhân viên thấy tên
  // bệnh nhân (tên thật nếu BE cho phép, không thì alias).
  const otherAlias = thread ? peerDisplayName(thread, currentUserId) : 'Bệnh nhân'
  const encryptionBadge = strategy.kind === 'encrypted'
  // Vault đang khoá → không được gửi (fail-closed). Nút gửi bị disable, kèm
  // gợi ý tiếng Việt yêu cầu mở khoá.
  const vaultLocked = strategy.kind === 'locked'
  // Strategy chưa xác định xong → cũng không gửi (fail-closed), nhưng chưa
  // hiện cổng mở khoá vì chưa biết user có key hay không.
  const strategyPending = strategy.kind === 'pending'
  const canSend = connected && input.trim().length > 0 && !vaultLocked && !strategyPending
  const inputExceedsWarn = input.length > MESSAGE_LENGTH_WARN_THRESHOLD

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--color-bg)]">
      {/* Công bố giám sát (escrow) — hiện TRƯỚC lần chat mã hoá đầu-cuối
          đầu tiên. Chỉ hiện 1 lần (server lưu mốc chấp nhận trên user). */}
      <EscrowDisclosureGate enabled={!readOnly && strategy.kind === 'encrypted'} />

      {/* Message list */}
      <div
        ref={listRef}
        onScroll={handleScroll}
        className="relative min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-4 sm:px-6 sm:py-5"
        data-testid="chat-message-list"
      >
        {historyLoading && allMessages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-sm text-slate-500">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
              <span className="text-[15px] italic text-slate-500">Đang mở hội thoại…</span>
            </div>
          </div>
        ) : allMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            {/* Editorial empty — quote glyph + serif heading */}
            <div
              className="mb-4 text-[64px] font-medium leading-none text-brand-200"
              style={{ fontStyle: 'italic' }}
              aria-hidden
            >
              &ldquo;
            </div>
            <h3 className="text-[28px] font-medium leading-tight tracking-[-0.015em] text-slate-900">
              Bắt đầu <em className="not-italic text-brand-600">câu chuyện</em>.
            </h3>
            <p className="mt-3 max-w-md text-[14px] leading-relaxed text-slate-600">
              {isLearningRoom
                ? 'Trao đổi trong buổi hẹn. Nội dung được lưu cùng phiên để người tham gia và giám sát viên có quyền xem lại.'
                : 'Gửi tin nhắn đầu tiên để bắt đầu cuộc trao đổi.'}
            </p>
            <div className="mt-6 flex items-center gap-2 text-[11px] font-semibold text-slate-400">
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
                    !isOwn && (!prev || prev.senderId !== m.senderId || m.kind === 'system')
                  // Observer xem hội thoại của 2 người khác → đặt tên theo người gửi.
                  const senderName = readOnly ? senderDisplayName(m, thread) : otherAlias
                  // Tin plaintext gửi TẠM THỜI (bạn kia chưa có key) → gắn
                  // nhãn "Chưa mã hoá" để người dùng không tưởng đã mã hoá.
                  const plaintextTemp =
                    strategy.kind === 'plaintext' &&
                    strategy.reason === 'peer-no-key' &&
                    !!m.body &&
                    !m.ciphertext
                  return (
                    <div key={m.id} className="space-y-2">
                      <ChatMessage
                        message={m}
                        isOwn={isOwn}
                        decryptedBody={decryptedBodies.get(m.id)}
                        // Luôn truyền TÊN THẬT — không bao giờ `undefined`.
                        // BUG đã sửa: trước đây `otherAlias={showAlias ? senderName : undefined}`
                        // rơi vào default `'BN'` của ChatMessage, trong khi nhãn
                        // "· TVV" vẫn render → tin đầu nhóm hiện "Cô Linh · TVV",
                        // tin sau hiện "BN · TVV". Việc ẩn/hiện nhãn nay do
                        // `showSenderLabel` quyết định, tách bạch với tên.
                        otherAlias={senderName}
                        showSenderLabel={showAlias}
                        viewerRole={viewerRole}
                        peerReadAt={peerReadAt}
                        vaultLocked={vaultLocked || strategyPending}
                        plaintextTemp={plaintextTemp}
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
          <Button
            variant="tinted"
            size="sm"
            onClick={() =>
              listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
            }
            className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/90 shadow-md backdrop-blur-xl hover:bg-white"
            data-testid="chat-jump-latest"
          >
            <ChevronUp aria-hidden="true" />
            Tin nhắn mới
          </Button>
        )}
      </div>

      {readOnly ? (
        <div className="space-y-2 border-t border-slate-900/[0.06] p-3">
          <ObserverBanner thread={thread} />
          {!isLearningRoom && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                {strategy.kind === 'locked'
                  ? 'Cần mở kho khóa để đọc tin mã hóa.'
                  : strategy.kind === 'encrypted'
                    ? 'Chỉ giải mã tin có khóa được cấp cho tài khoản của bạn.'
                    : 'Tin không mã hóa có thể đọc trực tiếp; tin mã hóa cần khóa hợp lệ.'}
              </span>
              <Button variant="outline" size="sm" onClick={() => setKeyDialogOpen(true)}>
                Mở / quản lý khóa E2E
              </Button>
            </div>
          )}
        </div>
      ) : (
        /* Input area — white with hairline, brand send button */
        <div
          className="cbt-bar max-h-[65%] shrink-0 overflow-y-auto overscroll-contain border-t border-slate-900/[0.06] px-3 py-2.5 sm:px-6 sm:py-3"
          data-testid="chat-input-area"
        >
          {' '}
          <div className="mx-auto max-w-2xl">
            {/* Status row — encryption badge only (Phase 11: ẩn ConnectionPill
              vì nhiễu UX; vẫn log connected state trong console nếu debug). */}
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium">
              <div className="flex items-center gap-2.5 text-slate-500">
                {encryptionBadge && (
                  <span
                    className="hidden items-center gap-1 text-emerald-700 sm:inline-flex"
                    data-testid="chat-encryption-badge"
                  >
                    <Lock className="h-2.5 w-2.5" />
                    E2E
                  </span>
                )}
                {/* Quản lý khoá ngay trong khung chat — không cần trang riêng. */}
                {!isLearningRoom && (
                  <button
                    type="button"
                    onClick={() => setKeyDialogOpen(true)}
                    className="inline-flex items-center gap-1 text-slate-500 transition-colors hover:text-brand-700"
                    title="Quản lý khoá mã hoá E2E"
                    data-testid="chat-key-button"
                  >
                    <KeyRound className="h-2.5 w-2.5" aria-hidden="true" />
                    Khoá E2E
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                {vaultLocked && (
                  <span
                    className="inline-flex items-center gap-1 font-semibold text-brand-700"
                    data-testid="chat-locked-hint"
                  >
                    <Lock className="h-2.5 w-2.5" />
                    Nhập mật khẩu mã hoá để gửi tin
                  </span>
                )}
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

            {/* Cổng mở khoá — chỉ hiện khi vault đang khoá. */}
            {vaultLocked && (
              <div className="mb-2.5">
                <ChatUnlockGate userId={currentUserId} onUnlocked={refreshStrategy} />
              </div>
            )}

            {/* Chưa thiết lập khoá E2E → mời thiết lập ngay tại chỗ. */}
            {!isLearningRoom && keyStatus.status === 'none' && !readOnly && (
              <div
                className="mb-2.5 flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                data-testid="chat-key-setup-banner"
              >
                <div className="flex items-start gap-2">
                  <ShieldAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <p className="text-[12.5px] leading-relaxed text-amber-900">
                    Bạn chưa thiết lập khoá mã hoá. Thiết lập ngay để tin nhắn được mã hoá đầu cuối.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="shrink-0"
                  onClick={() => setKeyDialogOpen(true)}
                  data-testid="chat-key-setup-open"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  Thiết lập khoá
                </Button>
              </div>
            )}

            {!isLearningRoom && (
              <details
                ref={assistantRef}
                className="mb-3 max-h-[25dvh] overflow-y-auto overscroll-contain rounded-lg border p-3"
              >
                <summary className="cursor-pointer text-sm font-medium">
                  Hỗ trợ soạn tin nhắn với AI
                </summary>
                <ContextAssistant
                  capability="conversation"
                  contextVersion={threadId}
                  title="Soạn nháp từ nội dung bạn chia sẻ"
                  allowSharedText
                  onAccept={(draft) => {
                    setInput(draft)
                    if (assistantRef.current) assistantRef.current.open = false
                    requestAnimationFrame(() => {
                      inputRef.current?.focus({ preventScroll: true })
                      inputRef.current?.scrollIntoView({ block: 'nearest' })
                    })
                  }}
                />
              </details>
            )}

            {/* iOS-style pill composer: the field and the round send button share
              one capsule; send only lights up once there is something to send. */}
            <div className="relative flex items-end gap-1 rounded-[1.75rem] bg-slate-100 py-1.5 pl-4 pr-1.5 transition-shadow focus-within:ring-2 focus-within:ring-brand-600/30">
              <Textarea
                ref={inputRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onBlur={() => emitTyping('stop')}
                placeholder="Nhập tin nhắn… (Enter để gửi)"
                aria-label="Tin nhắn"
                disabled={!connected}
                maxLength={MAX_MESSAGE_BODY_LENGTH}
                className="max-h-40 min-h-9 min-w-0 flex-1 resize-none overflow-x-hidden overflow-y-auto [overflow-wrap:anywhere] rounded-none border-0 bg-transparent px-0 py-1.5 leading-relaxed text-slate-900 placeholder:text-slate-400 focus-visible:ring-0 [field-sizing:content]"
                rows={1}
                data-testid="chat-input"
              />
              <ChatMediaPicker
                disabled={!connected || !['encrypted', 'plaintext'].includes(strategy.kind)}
                onEmoji={(emoji) => {
                  setInput((text) => (text + emoji).slice(0, MAX_MESSAGE_BODY_LENGTH))
                  inputRef.current?.focus()
                }}
                onSendMedia={(body) => {
                  if (!connected || !['encrypted', 'plaintext'].includes(strategy.kind))
                    return false
                  const id = crypto.randomUUID()
                  return strategy.kind === 'encrypted'
                    ? sendE2E(body, id).ok
                    : sendMessage(body, id)
                }}
              />
              <VoiceRecorder
                compact
                key={threadId}
                disabled={
                  !connected || (strategy.kind !== 'encrypted' && strategy.kind !== 'plaintext')
                }
                onSend={async (blob, duration) => {
                  if (
                    !connected ||
                    (strategy.kind !== 'encrypted' && strategy.kind !== 'plaintext')
                  )
                    return false
                  const encrypted = await encryptVoice(await blob.arrayBuffer())
                  const form = new FormData()
                  form.append(
                    'file',
                    new Blob([encrypted.content], { type: 'application/octet-stream' }),
                    'voice.bin',
                  )
                  const file = await httpClient.post(
                    `/chat/threads/${encodeURIComponent(threadId)}/voice`,
                    form,
                    { headers: { 'Content-Type': undefined } },
                  )
                  const body = encodeVoiceMessage({
                    id: file.id,
                    mime: blob.type,
                    duration,
                    key: encrypted.key,
                    iv: encrypted.iv,
                  })
                  const clientMessageId = crypto.randomUUID()
                  return new Promise((resolve, reject) => {
                    const timer = setTimeout(
                      () => reject(new Error('Chưa nhận được xác nhận gửi. Hãy kiểm tra kết nối.')),
                      15000,
                    )
                    const acknowledge = (ack) => {
                      clearTimeout(timer)
                      if (ack?.ok) resolve(true)
                      else reject(new Error(ack?.error || 'Không gửi được bản ghi âm.'))
                    }
                    const sent =
                      strategy.kind === 'plaintext'
                        ? sendMessage(body, clientMessageId, acknowledge)
                        : sendE2E(body, clientMessageId, acknowledge).ok
                    if (!sent) {
                      clearTimeout(timer)
                      resolve(false)
                    }
                  })
                }}
              />
              <Button
                onClick={handleSend}
                disabled={!canSend}
                variant="brand"
                size="icon"
                className="h-9 w-9 shrink-0 rounded-full disabled:bg-slate-300 disabled:opacity-100"
                title="Gửi (Enter)"
                aria-label="Gửi"
                data-testid="chat-send-button"
              >
                <Send aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Trung tâm quản lý khoá E2E — thiết lập / mở khoá / khôi phục / xoay. */}
      {!isLearningRoom && (
        <ChatKeyDialog
          open={keyDialogOpen}
          onOpenChange={setKeyDialogOpen}
          userId={currentUserId}
          onKeyReady={() => {
            refreshKeyStatus()
            refreshStrategy()
          }}
        />
      )}
    </div>
  )
}

/** Thay composer khi supervisor/admin chỉ quan sát hội thoại client ↔ bác sĩ. */
function ObserverBanner({ thread }) {
  return (
    <div
      className="cbt-bar border-t border-slate-900/[0.06] px-3 py-3 sm:px-6"
      data-testid="chat-observer-banner"
      role="note"
    >
      <div className="mx-auto flex max-w-2xl items-center gap-2 text-[13px] text-slate-600">
        <Eye className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <span>
          Bạn đang quan sát hội thoại giữa{' '}
          <strong className="font-semibold text-slate-900">{threadClientName(thread)}</strong> và{' '}
          <strong className="font-semibold text-slate-900">
            {thread?.counselorName || 'tham vấn viên'}
          </strong>
          . Chế độ chỉ đọc — mở kênh giám sát để nhắn trực tiếp với bệnh nhân.
        </span>
      </div>
    </div>
  )
}

function DaySeparator({ day, label }) {
  const num = dayNumber(day)
  return (
    <div className="my-2 flex items-center gap-4 px-1" data-testid="chat-day-separator">
      <span className="text-[11px] font-semibold text-slate-400 tabular-nums">Ngày {num}</span>
      <span className="h-px flex-1 bg-slate-200" />
      <span className="text-[11px] font-medium text-slate-500">{label}</span>
      <span className="h-px flex-1 bg-slate-200" />
    </div>
  )
}

function TypingIndicator({ otherAlias }) {
  const label = otherAlias || 'Bệnh nhân'
  return (
    <div
      className="flex animate-fade-in-up items-end gap-2 px-1"
      data-testid="chat-typing-indicator"
    >
      <div className="flex h-8 w-8 shrink-0 items-end">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-eduwell text-[11px] font-semibold text-white shadow-glow-brand ring-2 ring-white">
          {label.slice(0, 2).toUpperCase()}
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-1.5">
          <Dot delay="0s" />
          <Dot delay="0.2s" />
          <Dot delay="0.4s" />
        </div>
        <span className="text-[11px] italic text-slate-500">{label} đang viết…</span>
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
