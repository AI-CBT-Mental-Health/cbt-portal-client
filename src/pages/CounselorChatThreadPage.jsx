/**
 * @file CounselorChatThreadPage — 1 thread chat cho counselor.
 *
 * Route: /therapist/chat/:threadId (render trong <Outlet /> của CounselorChatInboxPage)
 *
 * Phase 11 redesign: chat thread chiếm full cột phải, không có card border
 * bao ngoài (borderless, focus vào nội dung). Header gradient, body nền subtle.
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
        <p className="text-sm text-slate-500">Thread có thể đã bị archive hoặc bạn không có quyền truy cập.</p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col" data-testid="counselor-chat-thread">
      <ChatThreadHeader thread={thread} currentUserRole={user?.role} />
      <div className="min-h-0 flex-1">
        <ChatThread
          threadId={threadId}
          currentUserId={user?.id}
          authToken={null}
        />
      </div>
    </div>
  )
}
