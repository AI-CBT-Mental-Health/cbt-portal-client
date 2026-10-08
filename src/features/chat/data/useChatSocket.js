/**
 * Chat hooks — REST API calls + WebSocket subscription.
 *
 * ADR-002 §6 (FE module):
 *  - useChatThreads()     list threads cua user
 *  - useChatHistory(id)   paginated history
 *  - useChatSocket(id)    real-time subscribe + send/read
 *  - useCreateThread()    tao thread moi (client only)
 *  - useMarkThreadRead()  mark read
 *
 * WebSocket: socket.io client connect ws://<host>/chat voi JWT trong auth.token.
 */
import { useEffect, useRef, useState, useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'

import { apiFetch } from '@/core/http/httpClient'

const RESOURCE = 'chat'

/** @typedef {{id: string, threadId: string, senderId: string, senderRole: 'client'|'counselor', body: string|null, clientMessageId: string|null, readAt: string|null, createdAt: string, updatedAt: string}} ChatMessage */
/** @typedef {{id: string, clientId: string, counselorId: string, clientAlias: string, lastMessageAt: string|null, clientUnreadCount: number, counselorUnreadCount: number, archivedAt: string|null, createdAt: string, updatedAt: string}} ChatThread */

// ─── useChatThreads ─────────────────────────────────────────────────────────

export function useChatThreads() {
  return useQuery({
    queryKey: [RESOURCE, 'threads'],
    queryFn: async () => {
      const res = await apiFetch('/chat/threads')
      /** @type {{threads: ChatThread[], totalUnread: number}} */
      const data = await res.json()
      return data
    },
    staleTime: 30_000,
  })
}

// ─── useChatThread (single) ─────────────────────────────────────────────────

export function useChatThread(threadId) {
  return useQuery({
    queryKey: [RESOURCE, 'threads', threadId],
    queryFn: async () => {
      const res = await apiFetch(`/chat/threads/${threadId}`)
      /** @type {{thread: ChatThread}} */
      const data = await res.json()
      return data.thread
    },
    enabled: !!threadId,
    staleTime: 60_000,
  })
}

// ─── useChatHistory ─────────────────────────────────────────────────────────

export function useChatHistory(threadId) {
  return useQuery({
    queryKey: [RESOURCE, 'threads', threadId, 'messages'],
    queryFn: async () => {
      const res = await apiFetch(`/chat/threads/${threadId}/messages?limit=50`)
      /** @type {{messages: ChatMessage[], nextCursor: string|null}} */
      const data = await res.json()
      return data
    },
    enabled: !!threadId,
    staleTime: 30_000,
  })
}

// ─── useCreateThread ────────────────────────────────────────────────────────

export function useCreateThread() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ counselorId }) => {
      const res = await apiFetch('/chat/threads', {
        method: 'POST',
        body: JSON.stringify({ counselorId }),
      })
      /** @type {{thread: ChatThread}} */
      const data = await res.json()
      return data.thread
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [RESOURCE, 'threads'] })
    },
  })
}

// ─── useMarkThreadRead ──────────────────────────────────────────────────────

export function useMarkThreadRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ threadId }) => {
      const res = await apiFetch(`/chat/threads/${threadId}/read`, { method: 'POST' })
      return res.json()
    },
    onSuccess: (_, { threadId }) => {
      qc.invalidateQueries({ queryKey: [RESOURCE, 'threads', threadId, 'messages'] })
      qc.invalidateQueries({ queryKey: [RESOURCE, 'threads'] })
    },
  })
}

// ─── useChatSocket ──────────────────────────────────────────────────────────

/**
 * @typedef {Object} UseChatSocketReturn
 * @property {boolean} connected
 * @property {boolean} reconnecting
 * @property {ChatMessage[]} liveMessages
 * @property {(body: string, clientMessageId: string) => boolean} sendMessage
 * @property {(envelope: {ciphertext: string, nonce: string, senderPubkeyId: string, signature: string}, clientMessageId: string) => boolean} sendEncryptedMessage
 * @property {() => void} markRead
 * @property {(state: 'start'|'stop') => void} emitTyping
 * @property {boolean} otherTyping
 * @property {Socket|null} socket — exposed cho useE2EChat layer (Phase 8.4)
 */

/**
 * WebSocket subscription cho 1 thread.
 * - Auto connect khi co threadId + auth token.
 * - Auto join room thread:<id>.
 * - Expose sendMessage, markRead, typing events.
 */
export function useChatSocket(threadId, currentUserId, authToken) {
  const [connected, setConnected] = useState(false)
  const [reconnecting, setReconnecting] = useState(false)
  const [liveMessages, setLiveMessages] = useState([])
  const [otherTyping, setOtherTyping] = useState(false)
  const socketRef = useRef(/** @type {Socket|null} */ (null))
  const typingTimeoutRef = useRef(/** @type {NodeJS.Timeout|null} */ (null))

  useEffect(() => {
    if (!threadId || !authToken) return

    // Build WS URL (cung host voi API, khac path)
    const apiBase = import.meta.env.VITE_API_URL || window.location.origin
    const socket = io(apiBase, {
      path: '/chat',
      // Gui httpOnly cookie qua WS upgrade (browser tu dong them credential)
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    })
    socketRef.current = socket

    socket.on('connect', () => {
      setConnected(true)
      setReconnecting(false)
      socket.emit('thread:join', { threadId })
    })

    socket.on('disconnect', () => {
      setConnected(false)
    })

    socket.on('reconnect_attempt', () => {
      setReconnecting(true)
    })

    socket.on('connect_error', (err) => {
      console.error('[WS] connect error:', err.message)
    })

    socket.on('message:new', ({ message }) => {
      setLiveMessages((prev) => {
        // Idempotency: neu message da co (gui tu sender), bo qua
        if (prev.some((m) => m.id === message.id)) return prev
        return [...prev, message]
      })
    })

    socket.on('read:ack', () => {
      // Trigger re-fetch messages de cap nhat readAt
      // (Cach don gian: invalidate query, FE se refetch)
    })

    socket.on('typing:start', ({ userId }) => {
      if (userId !== currentUserId) {
        setOtherTyping(true)
        // Auto-clear typing sau 5s neu typing:stop khong den
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
        typingTimeoutRef.current = setTimeout(() => setOtherTyping(false), 5000)
      }
    })

    socket.on('typing:stop', ({ userId }) => {
      if (userId !== currentUserId) {
        setOtherTyping(false)
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current)
          typingTimeoutRef.current = null
        }
      }
    })

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
      socket.disconnect()
      socketRef.current = null
    }
  }, [threadId, authToken, currentUserId])

  const sendMessage = useCallback(
    (body, clientMessageId) => {
      if (!socketRef.current || !connected) return false
      socketRef.current.emit('message:send', { threadId, body, clientMessageId })
      return true
    },
    [threadId, connected],
  )

  /**
   * Phase 8.4: gửi 1 message E2E encrypted.
   * @param {{ciphertext: string, nonce: string, senderPubkeyId: string, signature: string}} envelope
   * @param {string} clientMessageId
   * @returns {boolean}
   */
  const sendEncryptedMessage = useCallback(
    (envelope, clientMessageId) => {
      if (!socketRef.current || !connected) return false
      socketRef.current.emit('message:send', { threadId, envelope, clientMessageId })
      return true
    },
    [threadId, connected],
  )

  const markRead = useCallback(() => {
    if (!socketRef.current || !connected) return
    socketRef.current.emit('message:read', { threadId })
  }, [threadId, connected])

  const emitTyping = useCallback(
    (state) => {
      if (!socketRef.current || !connected) return
      socketRef.current.emit(`typing:${state}`, { threadId })
    },
    [threadId, connected],
  )

  return {
    connected,
    liveMessages,
    sendMessage,
    sendEncryptedMessage,
    markRead,
    emitTyping,
    otherTyping,
    reconnecting,
    socket: socketRef.current,
  }
}
