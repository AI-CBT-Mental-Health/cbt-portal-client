/**
 * @file CounselorChatThreadPanel — render 1 thread chat bên trong split-view
 * của CounselorChatInboxPage (aside + main).
 *
 * Component này dùng chung cho:
 * - Inbox split-view (`/therapist/chat`) khi counselor click thread trong
 *   sidebar — `useActiveThreadStore` cung cấp threadId.
 * - Redirect từ route cũ `/therapist/chat/:threadId` (CounselorChatThreadPage)
 *   set store rồi navigate về `/therapist/chat` — `useActiveThreadStore` đã có
 *   threadId nên panel render bình thường.
 *
 * Phase 11 redesign: chat thread chiếm full cột phải, không card border bao
 * ngoài (borderless, focus vào nội dung).
 */
import { useMemo } from 'react'

import { ChatThreadHeader } from './ChatThreadHeader'
import { ChatThreadShell } from './ChatThreadShell'

import { useChatPresenceStore } from '@/features/chat/data/presenceStore'
import { useChatThread, useThreadPresence } from '@/features/chat/data/useChatSocket'
import { pickPeerPresence } from '@/features/chat/domain/presence'
import { useAuthStore } from '@/stores/authStore'

export function CounselorChatThreadPanel({ threadId }) {
  const user = useAuthStore((s) => s.user)
  const { data: thread, isLoading } = useChatThread(threadId)
  const { data: presencePeers } = useThreadPresence(threadId)
  const livePresence = useChatPresenceStore((s) => s.byUserId)

  /**
   * Presence của người bên kia — ưu tiên dữ liệu live từ socket, fallback về
   * REST snapshot.
   */
  const peerPresence = useMemo(() => {
    const peers = (presencePeers || []).map((peer) => {
      const live = livePresence[peer.userId]
      return live ? { ...peer, ...live } : peer
    })
    const peer = pickPeerPresence({
      peers,
      viewerRole: user?.role,
      currentUserId: user?.id,
    })
    if (!peer) return null
    return { online: peer.online, lastSeenAt: peer.lastSeenAt ?? null }
  }, [presencePeers, livePresence, user?.role, user?.id])

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-sm text-slate-500">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
          <span>Đang tải thread…</span>
        </div>
      </div>
    )
  }
  if (!thread) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
          <span className="text-2xl">⚠️</span>
        </div>
        <h3 className="text-base font-bold text-[var(--color-text)]">Thread không tồn tại</h3>
        <p className="text-sm text-slate-500">
          Thread có thể đã bị archive hoặc bạn không có quyền truy cập.
        </p>
      </div>
    )
  }

  return (
    <div
      className="flex h-full min-h-0 overflow-hidden flex-col"
      data-testid="counselor-chat-thread"
    >
      <ChatThreadShell
        threadId={threadId}
        currentUserId={user?.id}
        header={
          <ChatThreadHeader
            thread={thread}
            currentUserRole={user?.role}
            currentUserId={user?.id}
            peerPresence={peerPresence}
          />
        }
      />
    </div>
  )
}
