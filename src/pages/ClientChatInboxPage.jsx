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
import { MessageCircle, Search, ShieldCheck } from 'lucide-react'

import {
  EditorialCallout,
  EditorialHero,
  EditorialStat,
} from '@/components/ui'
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
          <div className="mb-2 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500">
            <ShieldCheck className="h-3 w-3" />
            <span>Mã hoá đầu cuối E2E</span>
          </div>
          <h1
            className="text-[24px] font-medium leading-tight tracking-[-0.015em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Cuộc trò chuyện
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Trò chuyện với tham vấn viên · bảo mật đầu cuối
          </p>
          {/* Search affordance (decorative — list tự filter khi user gõ) */}
          <div className="mt-3 flex items-center gap-2 border-b border-slate-300 px-1 py-1.5 text-xs text-slate-400">
            <Search className="h-3.5 w-3.5" />
            <span className="truncate">Tìm cuộc trò chuyện…</span>
            <span className="ml-auto rounded border border-slate-300 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
              Ctrl K
            </span>
          </div>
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
      <div className="mx-auto w-full max-w-2xl" data-testid="client-chat-empty-state">
        <EditorialHero
          eyebrow="Một."
          title="Chọn một cuộc"
          em="trò chuyện"
          description="Bấm vào một bác sĩ ở danh sách bên trái để mở khung chat. Hoặc vào AI chat để bắt đầu cuộc trò chuyện mới."
        />

        {/* Feature tags — inline hairline underline */}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px]">
          <span className="border-b border-emerald-300 pb-0.5 text-emerald-700">
            Mã hoá E2E
          </span>
          <span className="border-b border-brand-300 pb-0.5 text-brand-700">
            Nhiều bác sĩ
          </span>
          <span className="border-b border-slate-300 pb-0.5 text-slate-700">
            Realtime
          </span>
        </div>

        {/* Quick stat row — EditorialStat 3-up */}
        <section
          className="ed-rise mt-10 grid gap-8 sm:grid-cols-3"
          style={{ animationDelay: '200ms' }}
        >
          <EditorialStat value={0} caption="Hôm nay" />
          <EditorialStat value={0} caption="Chưa đọc" />
          <EditorialStat value={0} caption="Bác sĩ" />
        </section>

        <div className="mt-8">
          <EditorialCallout
            tone="slate"
            label="Lưu ý"
            message="Bạn có thể chat với nhiều bác sĩ cùng lúc — mỗi cuộc trò chuyện được mã hoá đầu cuối riêng, chỉ bạn và bác sĩ đó đọc được."
          />
        </div>

        {/* Decorative glyph nhỏ — tone-on-tone */}
        <div className="mt-8 flex justify-center text-slate-300">
          <MessageCircle className="h-10 w-10" strokeWidth={1.2} />
        </div>
      </div>
    </div>
  )
}
