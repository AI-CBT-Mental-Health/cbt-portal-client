/**
 * ClientChatThreadPage — trang chat giua client va counselor.
 *
 * Route: /client/chat/:threadId
 *
 * Phase 7: chat real-time voi counselor (parallel route voi /client/chat AI).
 * - Hien thi ChatThread voi tin nhan + input
 * - Header: ten counselor + alias (chinh minh khong thay alias)
 *
 * Phase 10 (Bug 3): khung chat phai la scroll view co dinh chieu cao, khong
 * de trang web phinh theo do dai message. Dung `h-[calc(100vh-8rem)]` o
 * root + `flex-1 min-h-0 overflow-hidden` o message area wrapper. `-8rem`
 * = topbar 4rem + main padding (py-8 = 4rem). Dat page vua khit available
 * height cua main wrapper, khong gay overflow body.
 */
import { useParams } from 'react-router-dom'

import { useActiveThread } from '@/features/chat/data/useActiveThread'
import { useChatThread } from '@/features/chat/data/useChatSocket'
import { ChatThread } from '@/features/chat/ui/ChatThread'
import { ChatThreadHeader } from '@/features/chat/ui/ChatThreadHeader'
import { useAuthStore } from '@/stores/authStore'

const CHAT_HEIGHT = 'h-[calc(100vh-8rem)]'

export function ClientChatThreadPage() {
  const { threadId } = useParams()
  const user = useAuthStore((s) => s.user)

  const { data: thread, isLoading } = useChatThread(threadId)
  // Bind thread — sidebar client cũng dùng để ẩn/hiện tab theo ngữ cảnh.
  useActiveThread(threadId, { clientId: user?.id, clientAlias: thread?.clientAlias })

  if (isLoading) {
    return (
      <div className={`flex ${CHAT_HEIGHT} items-center justify-center p-8 text-sm text-gray-500`}>
        Đang tải...
      </div>
    )
  }
  if (!thread) {
    return (
      <div className={`flex ${CHAT_HEIGHT} items-center justify-center p-8 text-sm text-red-500`}>
        Thread không tồn tại
      </div>
    )
  }

  return (
    <div
      className={`flex ${CHAT_HEIGHT} flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]`}
      data-testid="client-chat-thread"
    >
      <ChatThreadHeader thread={thread} currentUserRole={user?.role} />
      <div className="min-h-0 flex-1 overflow-hidden">
        <ChatThread threadId={threadId} currentUserId={user?.id} authToken={null} />
      </div>
    </div>
  )
}
