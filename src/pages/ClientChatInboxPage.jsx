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
          'flex w-full shrink-0 flex-col border-r border-slate-200 bg-white md:w-[340px] lg:w-[380px]',
          // Mobile: nếu đang mở 1 thread → ẩn list để thread chiếm full
          activeThreadId ? 'hidden md:flex' : 'flex',
        ].join(' ')}
      >
        {/* Sidebar header — editorial hairline */}
        <div className="border-b border-slate-200 px-5 pb-4 pt-5">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-medium text-slate-500">
            <ShieldCheck className="h-3 w-3" />
            <span>Mã hoá đầu cuối E2E</span>
          </div>
          <h1 className="text-[24px] font-medium leading-tight tracking-[-0.015em] text-slate-900">
            Cuộc trò chuyện
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Trò chuyện với tham vấn viên · bảo mật đầu cuối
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
        <MessageCircle className="h-12 w-12 text-slate-300" strokeWidth={1.2} aria-hidden="true" />
        <h2 className="mt-5 text-balance text-2xl font-semibold tracking-[-0.02em] text-slate-900">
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
