/**
 * @file CounselorChatThreadPage — 1 thread chat cho counselor.
 *
 * Route: /therapist/chat/:threadId (render trong <Outlet /> của CounselorChatInboxPage)
 *
 * Phase 10: ChatThread tự load system events qua `useSystemEvents(threadId)` →
 * cả counselor & client đều thấy anchor link "đã giao khoá học/quiz" trong
 * thread. Không cần truyền `localSystemMessages` nữa.
 */
import { useParams } from 'react-router-dom'

import { useActiveThread } from '@/features/chat/data/useActiveThread'
import { useChatThread } from '@/features/chat/data/useChatSocket'
import { ChatThread } from '@/features/chat/ui/ChatThread'
import { ChatThreadHeader } from '@/features/chat/ui/ChatThreadHeader'
import { useAuthStore } from '@/stores/authStore'

export function CounselorChatThreadPage() {
  const { threadId } = useParams()
  const user = useAuthStore((s) => s.user)

  const { data: thread, isLoading } = useChatThread(threadId)
  // Bind thread với store — sidebar dùng để ẩn/hiện các tab theo ngữ cảnh.
  useActiveThread(threadId, { clientId: thread?.clientId, clientAlias: thread?.clientAlias })

  if (isLoading) {
    return <div className="p-8 text-center text-sm text-gray-500">Đang tải...</div>
  }
  if (!thread) {
    return <div className="p-8 text-center text-sm text-red-500">Thread không tồn tại</div>
  }

  return (
    <div className="flex h-full flex-col">
      <ChatThreadHeader
        thread={thread}
        currentUserRole={user?.role}
      />
      <div className="flex-1 overflow-hidden">
        <ChatThread
          threadId={threadId}
          currentUserId={user?.id}
          authToken={null}
        />
      </div>
    </div>
  )
}
