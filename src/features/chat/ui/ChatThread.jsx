/**
 * ChatThread — full chat UI: message list + input + connection status.
 *
 * Gộp:
 *  - useChatHistory (REST initial load)
 *  - useChatSocket (WebSocket live)
 *  - useE2EChat (Phase 8: encrypt/decrypt layer)
 *  - merge history + live, dedupe by id, sort by createdAt
 *  - auto-scroll to bottom khi co message moi
 *  - input textarea + Enter to send, Shift+Enter newline
 *  - typing indicator
 *  - read receipt
 *  - mark read khi vao thread
 */
import { useState, useEffect, useRef, useMemo, useCallback } from 'react'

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

export function ChatThread({ threadId, currentUserId, authToken, localSystemMessages = [] }) {
  const [input, setInput] = useState('')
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
    // Persisted system events từ BE — counselor & client cùng thấy.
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

  // Decrypt tất cả messages có ciphertext. Memoize theo messages + strategy
  // để tránh decrypt lại mỗi render.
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

  // Auto-scroll to bottom + mark read khi vao thread
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
    if (connected && allMessages.length > 0) {
      markRead()
      markReadMut.mutate({ threadId })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allMessages.length, connected, threadId])

  const handleSend = useCallback(() => {
    const validation = validateMessageBody(input)
    if (!validation.valid) {
      alert(validation.error)
      return
    }
    const clientMessageId = crypto.randomUUID()
    // Ưu tiên E2E path nếu strategy = encrypted.
    let sent
    if (strategy.kind === 'encrypted') {
      sent = sendE2E(input.trim(), clientMessageId)
    } else {
      sent = sendMessage(input.trim(), clientMessageId)
    }
    if (sent) {
      setInput('')
      emitTyping('stop')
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

  const connectionStatus = !connected
    ? '● Mất kết nối — đang thử lại'
    : otherTyping
      ? 'Đang nhập...'
      : '● Đã kết nối'

  const encryptionBadge = strategy.kind === 'encrypted' ? '🔒 Mã hoá E2E' : null

  return (
    <div className="flex h-full flex-col">
      {/* Message list */}
      <div
        ref={listRef}
        className="flex-1 overflow-y-auto p-4"
        data-testid="chat-message-list"
      >
        {historyLoading && allMessages.length === 0 && (
          <div className="text-center text-sm text-gray-500">Đang tải...</div>
        )}
        {allMessages.map((m) => (
          <ChatMessage
            key={m.id}
            message={m}
            isOwn={m.senderId === currentUserId}
            decryptedBody={decryptedBodies.get(m.id)}
          />
        ))}
      </div>

      {/* Input area */}
      <div className="border-t bg-white p-3">
        <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
          <span className="flex items-center gap-2">
            <span
              className={
                !connected
                  ? 'text-red-500'
                  : otherTyping
                    ? 'text-blue-500'
                    : 'text-green-500'
              }
              data-testid="chat-connection-status"
            >
              {connectionStatus}
            </span>
            {encryptionBadge && (
              <span className="text-emerald-600" data-testid="chat-encryption-badge">
                {encryptionBadge}
              </span>
            )}
          </span>
          {input.length > MESSAGE_LENGTH_WARN_THRESHOLD && (
            <span className="text-orange-500" data-testid="chat-length-warn">
              Tin nhắn dài ({input.length}/{MAX_MESSAGE_BODY_LENGTH})
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onBlur={() => emitTyping('stop')}
            placeholder="Nhập tin nhắn... (Enter để gửi, Shift+Enter để xuống dòng)"
            disabled={!connected}
            maxLength={MAX_MESSAGE_BODY_LENGTH}
            className="flex-1 resize-none rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-100"
            rows={2}
            data-testid="chat-input"
          />
          <button
            onClick={handleSend}
            disabled={!connected || !input.trim()}
            className="rounded bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:bg-gray-300"
            data-testid="chat-send-button"
          >
            Gửi
          </button>
        </div>
      </div>
    </div>
  )
}
