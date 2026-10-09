/**
 * @file CounselorChatInboxPage — split-view 2 cột: thread list | chat thread.
 *
 * Route: /therapist/chat
 *  - Cột trái: <ChatInboxList> — danh sách thread với unread count
 *  - Cột phải: <Outlet> — render <CounselorChatThreadPage /> khi có :threadId
 *
 * Trên mobile (<md): ẩn cột trái khi đã chọn 1 thread, ẩn cột phải khi
 * chưa chọn — dùng Outlet để React Router xử lý navigation mượt mà.
 */
import { useEffect } from 'react'
import { Outlet, useNavigate, useParams } from 'react-router-dom'

import { ChatInboxList } from '@/features/chat/ui/ChatInboxList'
import { useChatThreads } from '@/features/chat/data/useChatSocket.js'

export function CounselorChatInboxPage() {
  const { threadId } = useParams()
  const navigate = useNavigate()
  const { data } = useChatThreads()

  // UX: nếu counselor mở /therapist/chat mà chỉ có 1 thread duy nhất →
  // tự động chọn thread đó (tránh cảnh "mở lên mà trống trơn"). Nếu nhiều
  // thread hơn → để counselor chọn thủ công (đúng yêu cầu "1 bác sĩ nhiều
  // bệnh nhân").
  useEffect(() => {
    if (threadId) return
    const threads = data?.threads || []
    if (threads.length === 1) {
      navigate(`/therapist/chat/${threads[0].id}`, { replace: true })
    }
  }, [threadId, data, navigate])

  return (
    <div
      className="flex h-[calc(100vh-4rem)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]"
      data-testid="counselor-chat-inbox"
    >
      <aside
        className={[
          'w-full shrink-0 border-r border-[var(--color-border)] bg-white md:w-80',
          // Mobile: nếu đang mở 1 thread → ẩn list để thread chiếm full
          threadId ? 'hidden md:flex md:flex-col' : 'flex flex-col',
        ].join(' ')}
      >
        <div className="border-b border-[var(--color-border)] bg-gradient-to-r from-brand-50/60 to-white px-4 py-3">
          <h1 className="text-base font-bold">Hộp thư chat</h1>
          <p className="mt-0.5 text-xs text-[var(--color-muted)]">
            Bệnh nhân ẩn danh · mã hoá E2E
          </p>
        </div>
        <div className="flex-1 overflow-y-auto">
          <ChatInboxList />
        </div>
      </aside>
      <main
        className={[
          'flex-1 overflow-hidden bg-[var(--color-bg)]',
          // Mobile: ẩn thread khi chưa chọn
          threadId ? 'flex flex-col' : 'hidden md:flex md:flex-col',
        ].join(' ')}
      >
        <Outlet />
      </main>
    </div>
  )
}
