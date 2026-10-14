/**
 * @file CounselorChatThreadPage — wrapper chuyển hướng về split-view inbox.
 *
 * Route cũ `/therapist/chat/:threadId` được giữ để tương thích:
 * - Refresh trực tiếp URL → set activeThread trong store, navigate về
 *   `/therapist/chat` để render trong split-view (aside + main).
 * - Share link cho đồng nghiệp → cùng cơ chế.
 *
 * Không render chat thread trực tiếp ở route này nữa — toàn bộ UI chat
 * counselor giờ sống trong CounselorChatInboxPage (split-view), dùng
 * activeThread từ Zustand store làm state nguồn (giống Messenger / Gmail).
 */
import { useEffect } from 'react'
import { Navigate, useParams } from 'react-router-dom'

import { useChatThread } from '@/features/chat/data/useChatSocket'
import { useActiveThreadStore } from '@/stores/activeThreadStore'

export function CounselorChatThreadPage() {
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

  // Sau khi set store xong → redirect về /therapist/chat để render split-view.
  return <Navigate to="/therapist/chat" replace />
}
