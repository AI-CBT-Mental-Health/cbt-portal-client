/**
 * @file ClientChatInboxPage — split-view 2 cột cho client: thread list với
 * nhiều bác sĩ | chat thread đang chọn.
 *
 * Route: /client/chat
 *  - Cột trái: <ChatInboxList viewpoint="client"> — danh sách thread của
 *    client với các bác sĩ, với clientUnreadCount và filter "Tất cả / Chưa đọc"
 *    (không có "Đã giao" vì chỉ counselor mới giao bài).
 *  - Cột phải: <CounselorChatThreadPanel> nếu có active thread, hoặc empty
 *    state nếu chưa chọn.
 *
 * Phase 11: trước đây /client/chat là AI chat (ClientChatPage), nay đổi thành
 * inbox. AI chat chuyển sang /client/chat/ai.
 *
 * Lưu ý UX: KHÔNG auto-redirect sang thread đầu tiên. Client phải luôn thấy
 * được TOÀN BỘ danh sách thread — 1 client có thể chat với nhiều bác sĩ.
 */
import { MessageCircle, ShieldCheck } from 'lucide-react'

import { useActiveThreadId } from '@/features/chat/data/useActiveThreadId'
import { ChatInboxList } from '@/features/chat/ui/ChatInboxList'
import { CounselorChatThreadPanel } from '@/features/chat/ui/CounselorChatThreadPanel'

export function ClientChatInboxPage() {
  const activeThreadId = useActiveThreadId()

  return (
    <div
      className="-mx-4 flex h-full min-h-0 flex-1 overflow-hidden border border-slate-200 border-x-0 bg-white sm:-mx-6 lg:-mx-8"
      data-testid="client-chat-inbox"
    >
      {/* ── Sidebar (thread list) ───────────────────────────────────────── */}
      <aside
        className={[
          'flex h-full min-h-0 w-full shrink-0 flex-col overflow-hidden border-r border-slate-200 bg-white md:w-[340px] lg:w-[380px]',
          // Mobile: nếu đang mở 1 thread → ẩn list để thread chiếm full
          activeThreadId ? 'hidden md:flex' : 'flex',
        ].join(' ')}
      >
        {/* Large-title header, as in iOS Messages */}
        <div className="px-5 pb-3 pt-6">
          <h1 className="text-[34px] font-bold leading-[1.1] tracking-[-0.025em] text-slate-900">
            Tin nhắn
          </h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            Mã hoá đầu cuối, chỉ bạn và tham vấn viên đọc được
          </p>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">
          <ChatInboxList viewpoint="client" />
        </div>
      </aside>

      {/* ── Main: thread hoặc empty state ──────────────────────────────── */}
      <main
        className={[
          'h-full min-h-0 flex-1 overflow-hidden',
          activeThreadId ? 'flex flex-col' : 'hidden md:flex md:flex-col',
        ].join(' ')}
      >
        {activeThreadId ? (
          <CounselorChatThreadPanel threadId={activeThreadId} />
        ) : (
          <EmptyInboxState />
        )}
      </main>
    </div>
  )
}

/**
 * EmptyInboxState — client chưa có thread nào hoặc chưa chọn thread.
 * Hướng dẫn rõ ràng: bấm vào 1 cuộc trò chuyện ở sidebar, hoặc mở AI chat
 * để tạo thread mới với bác sĩ.
 */
function EmptyInboxState() {
  return (
    <div className="flex h-full items-center justify-center overflow-y-auto p-6">
      <div
        className="mx-auto flex w-full max-w-md flex-col items-center text-center"
        data-testid="client-chat-empty-state"
      >
        <span
          className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600"
          aria-hidden="true"
        >
          <MessageCircle className="h-8 w-8" strokeWidth={1.75} />
        </span>
        <h2 className="mt-5 text-balance text-2xl font-bold tracking-[-0.02em] text-slate-900">
          Chọn một cuộc trò chuyện
        </h2>
        <p className="mt-2 text-pretty text-[15px] leading-relaxed text-slate-600">
          Bấm vào một tham vấn viên ở danh sách bên trái để mở khung chat. Mỗi cuộc trò chuyện được
          mã hoá đầu cuối riêng, chỉ bạn và tham vấn viên đó đọc được.
        </p>
      </div>
    </div>
  )
}
