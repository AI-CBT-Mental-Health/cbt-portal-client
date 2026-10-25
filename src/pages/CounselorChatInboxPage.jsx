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
import { MessageCircle, Search, ShieldCheck } from 'lucide-react'

import {
  EditorialCallout,
  EditorialHero,
  EditorialStat,
} from '@/components/ui'
import { useActiveThreadId } from '@/features/chat/data/useActiveThreadId'
import { ChatInboxList } from '@/features/chat/ui/ChatInboxList'
import { CounselorChatThreadPanel } from '@/features/chat/ui/CounselorChatThreadPanel'

export function CounselorChatInboxPage({ viewpoint = 'counselor' }) {
  const activeThreadId = useActiveThreadId()

  return (
    <div
      className="-mx-4 flex h-full min-h-0 overflow-hidden border border-slate-200 border-x-0 bg-white sm:-mx-6 lg:-mx-8"
      data-testid="counselor-chat-inbox"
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
            Hộp thư chat
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Bệnh nhân ẩn danh · bảo mật đầu cuối
          </p>
          {/* Search affordance (decorative — list tự filter khi user gõ) */}
          <div className="mt-3 flex items-center gap-2 border-b border-slate-300 px-1 py-1.5 text-xs text-slate-400">
            <Search className="h-3.5 w-3.5" />
            <span className="truncate">Tìm bệnh nhân hoặc tin nhắn…</span>
            <span className="ml-auto rounded border border-slate-300 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
              Ctrl K
            </span>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">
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
    <div className="flex h-full items-center justify-center overflow-y-auto p-6">
      <div className="mx-auto w-full max-w-2xl" data-testid="chat-empty-state">
        <EditorialHero
          eyebrow="Một."
          title="Chọn một cuộc"
          em="trò chuyện"
          description="Bấm vào một bệnh nhân ở danh sách bên trái để mở khung chat. Toàn bộ tin nhắn được mã hoá đầu cuối — chỉ bạn và bệnh nhân mới đọc được."
        />

        {/* Feature tags — inline hairline underline */}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px]">
          <span className="border-b border-emerald-300 pb-0.5 text-emerald-700">
            Mã hoá E2E
          </span>
          <span className="border-b border-brand-300 pb-0.5 text-brand-700">
            Ẩn danh
          </span>
          <span className="border-b border-slate-300 pb-0.5 text-slate-700">
            Giao bài inline
          </span>
        </div>

        {/* Quick stat row — EditorialStat 3-up */}
        <section
          className="ed-rise mt-10 grid gap-8 sm:grid-cols-3"
          style={{ animationDelay: '200ms' }}
        >
          <EditorialStat value={0} caption="Hôm nay" />
          <EditorialStat value={0} caption="Chờ phản hồi" />
          <EditorialStat value={0} caption="Đã giao" />
        </section>

        <div className="mt-8">
          <EditorialCallout
            tone="slate"
            label="Lưu ý"
            message="Bạn có thể giao bài tập inline ngay trong khung chat — bệnh nhân nhận trực tiếp mà không cần chuyển trang."
          />
        </div>

        {/* Decorative glyph nhỏ — không blur, không gradient, chỉ text icon
            tone-on-tone để cân đối visual mà không nhiễu. */}
        <div className="mt-8 flex justify-center text-slate-300">
          <MessageCircle className="h-10 w-10" strokeWidth={1.2} />
        </div>
      </div>
    </div>
  )
}
