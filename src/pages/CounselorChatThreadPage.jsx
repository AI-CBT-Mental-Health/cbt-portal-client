/**
 * CounselorChatThreadPage — 1 thread chat cho counselor.
 *
 * Route: /therapist/chat/:threadId (render trong <Outlet /> cua CounselorChatInboxPage)
 */
import { useParams } from 'react-router-dom'

import { useAuthStore } from '@/stores/authStore'
import { ChatThread } from '@/features/chat/ui/ChatThread'
import { ChatThreadHeader } from '@/features/chat/ui/ChatThreadHeader'
import { useChatThread } from '@/features/chat/data/useChatSocket'

export function CounselorChatThreadPage() {
  const { threadId } = useParams()
  const user = useAuthStore((s) => s.user)

  const { data: thread, isLoading } = useChatThread(threadId)

  if (isLoading) {
    return <div className="p-8 text-center text-sm text-gray-500">Đang tải...</div>
  }
  if (!thread) {
    return <div className="p-8 text-center text-sm text-red-500">Thread không tồn tại</div>
  }

  return (
    <div className="flex h-full flex-col">
      <ChatThreadHeader thread={thread} currentUserRole={user?.role} />
      <div className="flex-1 overflow-hidden">
        <ChatThread threadId={threadId} currentUserId={user?.id} authToken={null} />
      </div>
    </div>
  )
}
