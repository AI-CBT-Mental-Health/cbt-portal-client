/**
 * @file CounselorChatInboxPage — split-view 2 cột: thread list | chat thread.
 *
 * Route: /therapist/chat
 *  - Cột trái: <ChatInboxList> — danh sách thread với unread count
 *  - Cột phải: <Outlet> khi có :threadId, hoặc empty state "chọn 1 thread"
 *
 * Phase 11 redesign (10/2026):
 *  - Header với gradient brand + decorative blobs + search/filter affordance
 *  - Empty state với glassmorphism card + illustration lớn
 *  - Mobile-first responsive: full-screen thread, slide-over list
 *
 * Lưu ý UX: KHÔNG auto-redirect sang thread đầu tiên. Counselor phải luôn
 * thấy được TOÀN BỘ danh sách thread — 1 bác sĩ có thể phụ trách nhiều bệnh
 * nhân cùng lúc, cần chuyển thread bằng 1 click.
 */
import { MessageCircle, Search, ShieldCheck } from 'lucide-react'
import { Outlet, useParams } from 'react-router-dom'

import { ChatInboxList } from '@/features/chat/ui/ChatInboxList'

export function CounselorChatInboxPage() {
  const { threadId } = useParams()

  return (
    <div
      className="flex h-[calc(100vh-8rem)] min-h-0 overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-gradient-to-br from-slate-50 via-white to-brand-50/30 shadow-[var(--shadow-card)]"
      data-testid="counselor-chat-inbox"
    >
      {/* ── Sidebar (thread list) ───────────────────────────────────────── */}
      <aside
        className={[
          'w-full shrink-0 flex-col border-r border-[var(--color-border)] bg-white/80 backdrop-blur-xl md:w-[340px] lg:w-[380px]',
          // Mobile: nếu đang mở 1 thread → ẩn list để thread chiếm full
          threadId ? 'hidden md:flex' : 'flex',
        ].join(' ')}
      >
        {/* Sidebar header: gradient brand + breadcrumb + search affordance */}
        <div className="relative overflow-hidden border-b border-[var(--color-border)] bg-eduwell px-5 pb-4 pt-5 text-white">
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-6 -left-4 h-24 w-24 rounded-full bg-secondary-400/30 blur-xl" />
          <div className="relative">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">
              <ShieldCheck className="h-3 w-3" />
              <span>Hộp thư mã hoá E2E</span>
            </div>
            <h1 className="mt-1 text-xl font-extrabold leading-tight">Hộp thư chat</h1>
            <p className="mt-1 text-xs text-white/80">
              Bệnh nhân ẩn danh · bảo mật đầu cuối
            </p>
            {/* Search affordance (decorative — list tự filter khi user gõ) */}
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-white/80 backdrop-blur">
              <Search className="h-3.5 w-3.5" />
              <span className="truncate">Tìm bệnh nhân hoặc tin nhắn…</span>
              <span className="ml-auto rounded-md border border-white/20 px-1.5 py-0.5 font-mono text-[10px] text-white/70">
                Ctrl K
              </span>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto bg-white/60">
          <ChatInboxList />
        </div>
      </aside>

      {/* ── Main: thread hoặc empty state ──────────────────────────────── */}
      <main
        className={[
          'flex-1 overflow-hidden',
          threadId ? 'flex flex-col' : 'hidden md:flex md:flex-col',
        ].join(' ')}
      >
        {threadId ? (
          <Outlet />
        ) : (
          <EmptyInboxState />
        )}
      </main>
    </div>
  )
}

/**
 * EmptyInboxState — glass card illustration khi counselor chưa chọn thread.
 * Có CTA + visual hint để bác sĩ biết phải làm gì tiếp theo.
 */
function EmptyInboxState() {
  return (
    <div className="relative flex h-full items-center justify-center overflow-hidden p-6">
      {/* Decorative background blobs */}
      <div className="pointer-events-none absolute -left-12 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-brand-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-12 top-1/3 h-64 w-64 rounded-full bg-secondary-200/50 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-accent-200/30 blur-2xl" />

      <div
        className="relative w-full max-w-md rounded-3xl border border-white/40 bg-white/70 p-8 text-center shadow-2xl backdrop-blur-xl"
        data-testid="chat-empty-state"
      >
        {/* Animated orb illustration */}
        <div className="relative mx-auto mb-6 h-24 w-24">
          <div className="absolute inset-0 animate-pulse rounded-full bg-eduwell/20 blur-xl" />
          <div className="absolute inset-2 rounded-full bg-gradient-to-br from-brand-500 to-secondary-500 opacity-90 shadow-glow-brand" />
          <div className="absolute inset-0 flex items-center justify-center text-white">
            <MessageCircle className="h-10 w-10" strokeWidth={1.8} />
          </div>
          {/* Floating dots */}
          <div className="absolute -right-1 top-2 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white" />
          <div className="absolute -bottom-1 -left-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />
        </div>

        <h2 className="text-xl font-extrabold leading-tight text-[var(--color-text)]">
          Chọn một cuộc trò chuyện
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
          Bấm vào một bệnh nhân ở danh sách bên trái để mở khung chat. Toàn bộ
          tin nhắn được mã hoá đầu cuối — chỉ bạn và bệnh nhân mới đọc được.
        </p>

        {/* Feature chips */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {[
            { label: 'Mã hoá E2E', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
            { label: 'Ẩn danh', tone: 'bg-brand-50 text-brand-700 border-brand-200' },
            { label: 'Giao bài inline', tone: 'bg-secondary-50 text-secondary-700 border-secondary-200' },
          ].map((chip) => (
            <span
              key={chip.label}
              className={`rounded-full border px-3 py-1 text-[11px] font-medium ${chip.tone}`}
            >
              {chip.label}
            </span>
          ))}
        </div>

        {/* Quick stat row */}
        <div className="mt-6 grid grid-cols-3 gap-2 border-t border-[var(--color-border)]/60 pt-4">
          <div>
            <div className="text-lg font-extrabold text-brand-700">0</div>
            <div className="text-[10px] uppercase tracking-wide text-[var(--color-muted)]">Hôm nay</div>
          </div>
          <div className="border-x border-[var(--color-border)]/60">
            <div className="text-lg font-extrabold text-brand-700">0</div>
            <div className="text-[10px] uppercase tracking-wide text-[var(--color-muted)]">Chờ phản hồi</div>
          </div>
          <div>
            <div className="text-lg font-extrabold text-brand-700">0</div>
            <div className="text-[10px] uppercase tracking-wide text-[var(--color-muted)]">Đã giao</div>
          </div>
        </div>
      </div>
    </div>
  )
}
