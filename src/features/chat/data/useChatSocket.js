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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { io } from 'socket.io-client'

import { useChatPresenceStore } from './presenceStore.js'

import { apiFetch } from '@/core/http/httpClient'
import { flattenInfinitePages, useInfiniteList } from '@/features/list-view/data/useInfiniteList'

const RESOURCE = 'chat'

/** @typedef {{id: string, threadId: string, senderId: string, senderRole: 'client'|'counselor'|'supervisor', body: string|null, clientMessageId: string|null, readAt: string|null, createdAt: string, updatedAt: string}} ChatMessage */
/**
 * @typedef {{id: string, clientId: string, counselorId: string|null, supervisorId: string|null, kind: 'care'|'supervision', clientAlias: string, lastMessageAt: string|null, clientUnreadCount: number, counselorUnreadCount: number, archivedAt: string|null, createdAt: string, updatedAt: string}} ChatThread
 */

// ─── useChatThreads ─────────────────────────────────────────────────────────

/**
 * Danh sách thread của user hiện tại — cursor pagination.
 *
 * BE tự suy vai trò từ JWT (`client` / `counselor` / `supervisor`), nên hook
 * không cần tham số — cùng endpoint phục vụ cả 3 phía.
 *
 * Trả shape phẳng (`threads`) + `totalUnread` để các page cũ không cần đổi.
 */
export function useChatThreads() {
  const query = useInfiniteList({
    resource: '/chat/threads',
    queryKey: [RESOURCE, 'threads', 'infinite'],
    staleTime: 30_000,
  })

  const threads = useMemo(
    () => flattenInfinitePages(query.data?.pages, 'threads'),
    [query.data?.pages],
  )

  // `totalUnread` do BE tính riêng (SUM unread_count) — không phụ thuộc
  // phân trang, nên giữ đúng khi chỉ tải 1 trang.
  const totalUnread = query.data?.pages?.[0]?.totalUnread ?? 0

  return { ...query, threads, totalUnread }
}

// ─── useChatThread (single) ─────────────────────────────────────────────────

export function useChatThread(threadId) {
  return useQuery({
    queryKey: [RESOURCE, 'threads', threadId],
    queryFn: async () => {
      // apiFetch (axios) đã unwrap data = { thread } qua interceptor.
      const res = await apiFetch(`/chat/threads/${threadId}`)
      return /** @type {{thread: ChatThread}} */ (res).thread
    },
    enabled: !!threadId,
    staleTime: 60_000,
  })
}

// ─── useThreadPresence ──────────────────────────────────────────────────────

/**
 * Trạng thái online của các thành viên thread (trừ người đang xem).
 *
 * Backend lưu presence in-memory (socket.io connection) → endpoint REST là
 * nguồn sự thật ban đầu; cập nhật trực tiếp đến từ event `presence:update`
 * (xem `useChatSocket`).
 *
 * @param {string} threadId
 */
export function useThreadPresence(threadId) {
  return useQuery({
    queryKey: [RESOURCE, 'threads', threadId, 'presence'],
    queryFn: async () => {
      const data = await apiFetch(`/chat/threads/${threadId}/presence`)
      return /** @type {{peers: {userId: string, role: string, online: boolean, lastSeenAt: string|null}[]}} */ (
        data
      ).peers
    },
    enabled: !!threadId,
    staleTime: 10_000,
    refetchInterval: 20_000,
  })
}

// ─── useChatHistory ─────────────────────────────────────────────────────────

export function useChatHistory(threadId) {
  return useQuery({
    queryKey: [RESOURCE, 'threads', threadId, 'messages'],
    queryFn: async () => {
      const data = await apiFetch(`/chat/threads/${threadId}/messages?limit=50`)
      return /** @type {{messages: ChatMessage[], nextCursor: string|null}} */ (data)
    },
    enabled: !!threadId,
    staleTime: 30_000,
  })
}

// ─── useCreateThread ────────────────────────────────────────────────────────

export function useCreateThread() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ counselorId, clientId }) => {
      const data = await apiFetch('/chat/threads', {
        method: 'POST',
        body: JSON.stringify({ counselorId, clientId }),
      })
      return /** @type {{thread: ChatThread}} */ (data).thread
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
      return apiFetch(`/chat/threads/${threadId}/read`, { method: 'POST' })
    },
    onSuccess: (_, { threadId }) => {
      qc.invalidateQueries({ queryKey: [RESOURCE, 'threads', threadId, 'messages'] })
      qc.invalidateQueries({ queryKey: [RESOURCE, 'threads'] })
    },
  })
}

// ─── useCreateSupervisionThread ────────────────────────────────────────────

/**
 * Mở (hoặc lấy lại) thread giám sát giữa client và giám sát viên.
 *
 * Client bỏ trống options để server tự chọn supervisor; supervisor truyền
 * clientId để mở thread chủ động với client trong phạm vi phụ trách.
 */
export function useCreateSupervisionThread() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (/** @type {{clientId?: string}} | undefined */ options) => {
      // Client gọi không tham số: `JSON.stringify(undefined)` ra `undefined` nên
      // request không có body, Express 5 để `req.body` là undefined và Zod
      // `z.object()` từ chối. Luôn gửi object (rỗng nếu không có clientId).
      const data = await apiFetch('/chat/threads/supervision', {
        method: 'POST',
        body: options ?? {},
      })
      return /** @type {{thread: ChatThread}} */ (data).thread
    },
    onSuccess: () => {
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
  const qc = useQueryClient()
  const [connected, setConnected] = useState(false)
  const [reconnecting, setReconnecting] = useState(false)
  const [liveMessages, setLiveMessages] = useState([])
  const [otherTyping, setOtherTyping] = useState(false)
  /** `userId -> { online, lastSeenAt }` — cập nhật trực tiếp từ `presence:update`. */
  const [presenceByUserId, setPresenceByUserId] = useState({})
  /** Thời điểm peer đọc hết tin nhắn (ISO) — dùng để bật dấu tick 2 ngay. */
  const [peerReadAt, setPeerReadAt] = useState(null)
  const socketRef = useRef(/** @type {Socket|null} */ (null))
  const typingTimeoutRef = useRef(/** @type {NodeJS.Timeout|null} */ (null))

  useEffect(() => {
    if (!threadId) return

    // Vite HMR + React StrictMode co the goi effect 2 lan. Clean up socket
    // cu (neu co) truoc khi tao socket moi de tranh 'Invalid namespace' do
    // 2 instance cung bind vao engine.io path.
    if (socketRef.current) {
      socketRef.current.removeAllListeners()
      socketRef.current.disconnect()
      socketRef.current = null
    }
    let cancelled = false

    // Build WS URL: cung origin voi FE de browser tu dong gui cookie same-site
    // (Qua Vite proxy /chat khi dev, hoac nginx reverse proxy khi prod).
    const apiBase = window.location.origin
    const socket = io(apiBase, {
      path: '/chat',
      // Gui httpOnly cookie qua WS upgrade (browser tu dong them credential)
      withCredentials: true,
      // Ưu tiên polling vì Vite proxy websocket upgrade hay fail ở dev.
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    })
    if (cancelled) {
      socket.disconnect()
      return
    }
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

    socket.on('read:ack', (payload) => {
      // Peer đã đọc → refetch messages (để `readAt` chính xác) + ghi nhận
      // `peerReadAt` để dấu tick 2 của tin nhắn của mình bật ngay.
      const readBy = payload?.readBy
      if (readBy && currentUserId && readBy === currentUserId) return
      qc.invalidateQueries({ queryKey: [RESOURCE, 'threads', threadId, 'messages'] })
      if (payload?.readAt) setPeerReadAt(payload.readAt)
    })

    socket.on('presence:update', (payload) => {
      const { userId: peerId, online, lastSeenAt } = payload || {}
      if (!peerId) return
      setPresenceByUserId((prev) => ({ ...prev, [peerId]: { online, lastSeenAt } }))
      useChatPresenceStore.getState().setPresence(peerId, !!online, lastSeenAt ?? null)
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
      cancelled = true
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
      socket.disconnect()
      socketRef.current = null
    }
  }, [threadId, currentUserId, qc])

  const sendMessage = useCallback(
    (body, clientMessageId, onAck) => {
      if (!socketRef.current || !connected) return false
      if (onAck) socketRef.current.emit('message:send', { threadId, body, clientMessageId }, onAck)
      else socketRef.current.emit('message:send', { threadId, body, clientMessageId })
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

  // socketRef.current thay đổi khi connect/reconnect; cache thành state để
  // consumer có thể depend vào nó mà không cần access ref ngoài render.
  const [socket, setSocket] = useState(/** @type {Socket|null} */ (null))
  useEffect(() => {
    setSocket(socketRef.current)
  }, [connected])

  return {
    connected,
    liveMessages,
    sendMessage,
    sendEncryptedMessage,
    markRead,
    emitTyping,
    otherTyping,
    reconnecting,
    socket,
    presenceByUserId,
    peerReadAt,
  }
}
