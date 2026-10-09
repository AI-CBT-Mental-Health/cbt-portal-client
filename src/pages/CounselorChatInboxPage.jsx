/**
 * @file CounselorChatInboxPage — split-view 2 cột: thread list | chat thread.
 *
 * Route: /therapist/chat
 *  - Cột trái: <ChatInboxList> — danh sách thread với unread count
 *  - Cột phải: <Outlet> khi có :threadId, hoặc empty state "chọn 1 thread"
 *
 * Lưu ý UX (Phase 10): KHÔNG auto-redirect sang thread đầu tiên. Counselor
 * phải luôn thấy được TOÀN BỘ danh sách thread của mình — 1 bác sĩ có thể
 * phụ trách nhiều bệnh nhân cùng lúc, cần chuyển thread bằng 1 click.
 *
 * Trên mobile (<md): ẩn cột trái khi đã chọn 1 thread, ẩn cột phải khi
 * chưa chọn — dùng Outlet để React Router xử lý navigation mượt mà.
 */
import { MessageCircle } from 'lucide-react'
import { Outlet, useParams } from 'react-router-dom'

import { ChatInboxList } from '@/features/chat/ui/ChatInboxList'

export function CounselorChatInboxPage() {
  const { threadId } = useParams()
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
        {threadId ? (
          <Outlet />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-eduwell text-white shadow-glow-brand">
              <MessageCircle className="h-7 w-7" />
            </div>
            <h2 className="text-base font-bold">Chọn một cuộc trò chuyện</h2>
            <p className="mt-1 max-w-sm text-sm text-[var(--color-muted)]">
              Bấm vào 1 bệnh nhân ở danh sách bên trái để mở khung chat. Tin
              nhắn được mã hoá đầu cuối (E2E) — chỉ bạn và bệnh nhân mới đọc
              được.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
