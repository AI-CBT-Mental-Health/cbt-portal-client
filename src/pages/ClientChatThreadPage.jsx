/**
 * ClientChatThreadPage — trang chat giua client va counselor.
 *
 * Route: /client/chat/:threadId
 *
 * Phase 7: chat real-time voi counselor (parallel route voi /client/chat AI).
 * - Hien thi ChatThread voi tin nhan + input
 * - Header: ten counselor + alias (chinh minh khong thay alias)
 */
import { useParams } from 'react-router-dom'

import { useAuthStore } from '@/stores/authStore'
import { ChatThread } from '@/features/chat/ui/ChatThread'
import { ChatThreadHeader } from '@/features/chat/ui/ChatThreadHeader'
import { useChatThread } from '@/features/chat/data/useChatSocket'

export function ClientChatThreadPage() {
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
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <ChatThreadHeader thread={thread} currentUserRole={user?.role} />
      <div className="flex-1 overflow-hidden">
        <ChatThread threadId={threadId} currentUserId={user?.id} authToken={null} />
      </div>
    </div>
  )
}
