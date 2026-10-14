/**
 * @file ClientChatThreadPage — wrapper chuyển hướng về split-view inbox.
 *
 * Route cũ `/client/chat/:threadId` được giữ để tương thích:
 * - Refresh trực tiếp URL → set activeThread trong store, navigate về
 *   `/client/chat` để render trong split-view (sidebar + main).
 * - Share link cho ai đó → cùng cơ chế.
 *
 * Không render chat thread trực tiếp ở route này nữa — toàn bộ UI chat
 * client giờ sống trong ClientChatInboxPage (split-view), dùng activeThread
 * từ Zustand store làm state nguồn (giống Messenger / Gmail).
 */
import { useEffect } from 'react'
import { Navigate, useParams } from 'react-router-dom'

import { useChatThread } from '@/features/chat/data/useChatSocket'
import { useActiveThreadStore } from '@/stores/activeThreadStore'

export function ClientChatThreadPage() {
  const { threadId } = useParams()
  const { data: thread, isLoading } = useChatThread(threadId)
  const setActiveThread = useActiveThreadStore((s) => s.setActiveThread)

  useEffect(() => {
    if (!thread) return
    setActiveThread({
      threadId: thread.id,
      clientId: thread.clientId,
      clientAlias: thread.clientAlias,
    })
  }, [thread, setActiveThread])

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-8rem)] items-center justify-center text-sm text-slate-500">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
          <span>Đang mở cuộc trò chuyện…</span>
        </div>
      </div>
    )
  }

  // Sau khi set store xong → redirect về /client/chat để render split-view.
  return <Navigate to="/client/chat" replace />
}
