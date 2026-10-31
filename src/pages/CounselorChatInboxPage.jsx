/**
 * @file CounselorChatInboxPage — split-view 2 cột: thread list | chat thread
 * (editorial redesign).
 *
 * Route: /therapist/chat
 *  - Cột trái: <ChatInboxList> — danh sách thread với unread count
 *  - Cột phải: <CounselorChatThreadPanel> nếu có active thread, hoặc empty
 *    state "chọn 1 thread" nếu chưa chọn.
 *
 * State nguồn: useActiveThreadStore (Zustand) thay vì URL param. Click 1
 * thread → set store, KHÔNG navigate URL (giống Messenger / Gmail). Route
 * cũ `/therapist/chat/:threadId` vẫn tồn tại nhưng chỉ dùng để set store
 * rồi redirect về `/therapist/chat` (back-compat cho refresh / share link).
 *
 * Lưu ý UX: KHÔNG auto-redirect sang thread đầu tiên. Counselor phải luôn
 * thấy được TOÀN BỘ danh sách thread — 1 bác sĩ có thể phụ trách nhiều bệnh
 * nhân cùng lúc, cần chuyển thread bằng 1 click.
 *
 * EDITORIAL REDESIGN (Phase 4.5 — /therapist/chat):
 *  - Sidebar header gradient bg-eduwell + decorative blobs → editorial
 *    hairline section (eyebrow uppercase + serif title + meta).
 *  - Empty state glassmorphism card → EditorialHero + EditorialStat 3-up.
 *  - Feature chips "rounded-full border" → inline-tag với border-b underline.
 *  - Layout 2-cột (aside + main) GIỮ NGUYÊN (functional split-view).
 *  - ChatInboxList component redesign tại file riêng.
 *  - Phase 14 redesign: <Outlet> chuyển thành <CounselorChatThreadPanel> inline,
 *    state nguồn là useActiveThreadStore (Zustand). Click thread KHÔNG navigate
 *    URL (giống Messenger / Gmail). Route cũ /therapist/chat/:threadId vẫn
 *    tồn tại nhưng chỉ dùng để set store rồi redirect về /therapist/chat.
 */
import { MessageCircle, ShieldCheck } from 'lucide-react'

import { EditorialCallout, EditorialHero } from '@/components/ui'
import { useActiveThreadId } from '@/features/chat/data/useActiveThreadId'
import { ChatInboxList } from '@/features/chat/ui/ChatInboxList'
import { CounselorChatThreadPanel } from '@/features/chat/ui/CounselorChatThreadPanel'

export function CounselorChatInboxPage({ viewpoint = 'counselor' }) {
  const activeThreadId = useActiveThreadId()

  return (
    <div
      className="-mx-4 flex h-full min-h-0 overflow-hidden border-y border-slate-900/[0.06] bg-white sm:-mx-6 lg:-mx-8"
      data-testid="counselor-chat-inbox"
    >
      {/* ── Sidebar (thread list) ───────────────────────────────────────── */}
      <aside
        className={[
          'flex min-h-0 w-full shrink-0 flex-col border-r border-slate-900/[0.06] bg-white md:w-[340px] lg:w-[380px]',
          // Mobile: nếu đang mở 1 thread → ẩn list để thread chiếm full
          activeThreadId ? 'hidden md:flex' : 'flex',
        ].join(' ')}
      >
        {/* Sidebar header — editorial hairline */}
        <div className="px-4 pb-1 pt-5">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-brand-700">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mã hoá đầu cuối</span>
          </div>
          <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-slate-900">
            Tin nhắn
          </h1>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden" data-testid="chat-inbox-scroll-region">
          <ChatInboxList viewpoint={viewpoint} />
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
 * EmptyInboxState — editorial pattern: EditorialHero + EditorialStat 3-up.
 *
 * Triết lý editorial: empty state là khoảnh khắc quan trọng nhất của một bác sĩ
 * mới — đó là lúc họ cần hướng dẫn rõ ràng. Editorial dùng serif 44px + em
 * gradient để "Chọn một cuộc trò chuyện" có trọng lượng tương xứng. Glassmorphism
 * + decorative blob thu hút ánh nhìn nhưng lại làm nhiễu chỉ dẫn.
 */
function EmptyInboxState() {
  return (
    <div className="flex h-full items-center justify-center overflow-y-auto bg-slate-50/60 p-6">
      <div className="mx-auto w-full max-w-md text-center" data-testid="chat-empty-state">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-brand-600/10 text-brand-700">
          <MessageCircle className="h-8 w-8" aria-hidden="true" />
        </div>
        <EditorialHero
          className="[&_h1]:text-3xl [&_h1]:sm:text-4xl [&_p]:mx-auto [&_p]:text-base"
          title="Chọn một cuộc"
          em="trò chuyện"
          description="Bấm vào một khách hàng ở danh sách bên trái để mở khung chat. Tin nhắn được mã hoá đầu cuối."
        />
        <EditorialCallout
          className="mt-8 text-left"
          tone="slate"
          label="Mẹo"
          message="Giao bài tập ngay trong khung chat bằng nút “Giao bài” — khách hàng nhận trực tiếp mà không cần chuyển trang."
        />
      </div>
    </div>
  )
}
