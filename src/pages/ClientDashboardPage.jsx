import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  ListChecks,
  Newspaper,
  Phone,
  UserRound,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui'
import { formatDateTime } from '@/core/format'
import { useChatThreads, useCreateThread } from '@/features/chat/data/useChatSocket'
import { ConnectionRequestsBanner } from '@/features/connection-requests/ui/ConnectionRequestsBanner'
import { useClientDashboard } from '@/features/dashboard/data/useDashboard'
import { DashboardHero } from '@/features/dashboard/ui/DashboardHero'
import { FeaturedTiles } from '@/features/dashboard/ui/FeaturedTiles'
import { useScheduleSessions } from '@/features/schedule/data/useSchedule'
import { getCurrentUser } from '@/stores/authStore'

/**
 * Secondary destinations. The primary ones (AI chat, mood, intake, exercises)
 * are photo tiles in `FeaturedTiles`; these stay as a plain grouped list. Icons
 * are bare glyphs in the single brand colour (as in iOS lists), not per-row
 * coloured chips, so the list does not compete with the photos.
 */
const SHORTCUTS = [
  {
    to: '/client/articles',
    label: 'Bài viết',
    sub: 'Giáo dục tâm lý',
    icon: Newspaper,
  },
  {
    to: '/client/exercises',
    label: 'Bài tập của tôi',
    sub: 'Bài được giao & đã nộp',
    icon: ListChecks,
  },
  {
    to: '/client/sessions',
    label: 'Chương trình CBT',
    sub: 'Bài tập hàng tuần',
    icon: BookOpen,
  },
]

function greetingFor(date) {
  const hour = date.getHours()
  if (hour < 11) return 'Chào buổi sáng'
  if (hour < 14) return 'Chào buổi trưa'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

/** Small uppercase-free label that sits above a figure inside a tile. */
function TileLabel({ children }) {
  return <div className="text-xs font-semibold text-slate-500">{children}</div>
}

function CrisisNotice() {
  return (
    <aside
      role="note"
      className="ed-fade flex items-start gap-3 rounded-2xl bg-rose-50 p-4 ring-1 ring-rose-200"
    >
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white">
        <Phone className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="text-sm leading-relaxed text-rose-900">
        Đánh giá gần nhất ghi nhận bạn đang cần được hỗ trợ thêm. Nếu bạn đang gặp khó khăn, hãy gọi{' '}
        <a href="tel:111" className="font-semibold underline underline-offset-2">
          111
        </a>{' '}
        (khủng hoảng tâm lý, 24/7) hoặc{' '}
        <a href="tel:115" className="font-semibold underline underline-offset-2">
          115
        </a>{' '}
        (cấp cứu).
      </p>
    </aside>
  )
}

function CounselorTile({ counselor, myThread, pending, onOpenChat }) {
  if (!counselor) {
    return (
      <div className="cbt-surface flex flex-col justify-center p-6 sm:col-span-2">
        <TileLabel>Tham vấn viên</TileLabel>
        <p className="mt-3 max-w-md text-base leading-relaxed text-slate-600">
          Bạn chưa được kết nối với tham vấn viên. Chọn một người phù hợp để bắt đầu.
        </p>
        <Link to="/client/counselors" className="cbt-action mt-5 self-start">
          Tìm tham vấn viên
          <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    )
  }

  return (
    <div className="cbt-surface flex flex-col justify-between gap-6 p-6 sm:col-span-2">
      <div>
        <TileLabel>Tham vấn viên</TileLabel>
        <div className="mt-4 flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <UserRound className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-xl font-semibold leading-tight text-slate-900">
              {counselor.title} {counselor.fullName}
            </div>
            <div className="mt-1 truncate text-sm text-slate-600">
              {counselor.specialty || 'Đang đồng hành cùng bạn'}
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="brand" onClick={onOpenChat} disabled={pending}>
          {myThread ? 'Mở chat' : pending ? 'Đang mở…' : 'Bắt đầu chat'}
        </Button>
        <span className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="ed-pulse h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          Đã kết nối
        </span>
      </div>
    </div>
  )
}

function ShortcutList() {
  return (
    <ul className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
      {SHORTCUTS.map(({ to, label, sub, icon: Icon }) => (
        <li key={to}>
          <Link
            to={to}
            className="group flex min-h-14 items-center gap-3.5 px-4 py-2.5 transition-colors duration-150 hover:bg-slate-900/[0.035] active:bg-slate-900/[0.06] sm:px-5"
          >
            <Icon
              className="h-5 w-5 shrink-0 text-brand-700"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium text-slate-900">{label}</span>
              <span className="block truncate text-xs text-slate-500">{sub}</span>
            </span>
            <ChevronRight
              className="h-4 w-4 shrink-0 text-slate-300 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function SafetyPlanTile({ plan }) {
  const done = plan.completionPercent >= 100
  return (
    <div className="cbt-surface flex flex-col gap-4 p-6">
      <div className="flex items-center justify-between">
        <TileLabel>Kế hoạch an toàn</TileLabel>
        <span className={`text-xs font-semibold ${done ? 'text-emerald-700' : 'text-amber-700'}`}>
          {plan.completionPercent}%
        </span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label="Mức hoàn thành kế hoạch an toàn"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={plan.completionPercent}
      >
        <div
          className="h-full rounded-full bg-brand-600 transition-[width] duration-700"
          style={{ width: `${plan.completionPercent}%` }}
        />
      </div>
      <p className="text-sm leading-relaxed text-slate-600">
        {done ? 'Đã hoàn thành.' : `Cập nhật lần cuối ${formatDateTime(plan.updatedAt)}`}
      </p>
      {!done && (
        <Link to="/client/crisis-support" className="cbt-action self-start">
          Hoàn thiện kế hoạch
          <ChevronRight aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

/**
 * Đánh giá ban đầu gần nhất: bản nháp 5P đã có chưa, và lối tắt quay lại.
 *
 * Thay cho tile đánh giá cũ. Không hiện điểm số nào vì luồng mới không có bảng
 * hỏi; chỉ hiện trạng thái hồ sơ.
 */
function IntakeTile({ isLoading, intake }) {
  const hasDraft = Boolean(intake?.formulation)
  return (
    <div className="cbt-surface flex flex-col gap-4 p-6">
      <TileLabel>Đánh giá ban đầu</TileLabel>
      {isLoading ? (
        <p role="status" className="text-sm text-slate-500">
          Đang tải…
        </p>
      ) : (
        <>
          <div className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-slate-900">
            {hasDraft ? 'Đã có bản nháp 5P' : intake?.completedAt ? 'Đã hoàn tất' : 'Chưa làm'}
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            {hasDraft
              ? 'Bản nháp AI đã sẵn sàng; chuyên gia sẽ xem lại trước khi dùng.'
              : 'Kể câu chuyện của bạn để nhận gợi ý tham vấn viên phù hợp.'}
          </p>
        </>
      )}
      <Link to="/client/intake" className="cbt-action self-start">
        {intake?.completedAt ? 'Xem lại đánh giá' : 'Làm đánh giá'}
        <ChevronRight aria-hidden="true" />
      </Link>
    </div>
  )
}

function MoodTile({ days }) {
  return (
    <div className="cbt-surface flex flex-col gap-4 p-6">
      <TileLabel>Nhật ký tâm trạng</TileLabel>
      <div className="flex items-baseline gap-1 text-5xl font-semibold leading-none tracking-[-0.03em] text-slate-900 tabular-nums">
        {days}
        <span className="text-lg font-medium tracking-normal text-slate-400">ngày</span>
      </div>
      <p className="text-sm leading-relaxed text-slate-600">
        Ghi đều đặn giúp tham vấn viên hiểu bạn hơn.
      </p>
      <Link to="/client/mood" className="cbt-action self-start">
        Mở nhật ký
        <ChevronRight aria-hidden="true" />
      </Link>
    </div>
  )
}

function UpcomingSessions({ sessions }) {
  return (
    <section aria-labelledby="upcoming-heading">
      <div className="mb-3 flex items-end justify-between px-1">
        <h2 id="upcoming-heading" className="text-xl font-semibold text-slate-900 sm:text-2xl">
          Phiên sắp tới
        </h2>
        {sessions.length > 0 && (
          <Link to="/client/sessions" className="cbt-action">
            Xem tất cả
          </Link>
        )}
      </div>
      {sessions.length === 0 ? (
        <div className="cbt-surface px-6 py-8 text-center text-sm text-slate-600">
          Chưa có buổi hẹn nào sắp tới.
        </div>
      ) : (
        <ol className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5">
              <div className="min-w-0">
                <div className="truncate text-[15px] font-medium text-slate-900">{s.title}</div>
                <div className="mt-0.5 text-xs text-slate-600">{formatDateTime(s.scheduledAt)}</div>
              </div>
              {(s.duration ?? s.durationMin) ? (
                <span className="shrink-0 rounded-full bg-slate-900/[0.05] px-2.5 py-1 text-xs font-medium text-slate-600 tabular-nums">
                  {s.duration ?? s.durationMin} phút
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/**
 * @file ClientDashboardPage — entry point of the client area.
 *
 * Apple-style layout: a greeting, then a bento of grouped surfaces (counselor,
 * tracking tiles) and inset lists (shortcuts, upcoming sessions). Every
 * surface is `.cbt-surface` on the grey canvas; feedback is on press.
 *
 * Data: `GET /dashboard/client`, `GET /schedule/sessions`, `GET /chat/threads`.
 */
export function ClientDashboardPage() {
  const user = getCurrentUser()
  const navigate = useNavigate()
  const { data, isLoading } = useClientDashboard()
  const { sessions } = useScheduleSessions()
  const { threads: chatData } = useChatThreads()
  const createThread = useCreateThread()

  // Nguy hiểm tức thì do server đánh giá sẵn trong hồ sơ đánh giá gần nhất.
  const isCrisis = data?.intake?.immediateDanger === true || data?.intake?.riskLevel === 'high'

  const now = new Date()
  const upcomingSessions = (sessions || [])
    .filter((s) => new Date(s.scheduledAt) >= now && s.status !== 'cancelled')
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
    .slice(0, 3)

  // Opens the 1:1 thread with the counselor (deep-link into the inbox).
  const myThread = (chatData || [])[0] || null
  const handleOpenChat = () => {
    if (myThread) {
      navigate(`/client/chat/${myThread.id}`)
    } else if (data?.counselor?.id) {
      createThread.mutate(
        { counselorId: data.counselor.id },
        { onSuccess: (thread) => navigate(`/client/chat/${thread.id}`) },
      )
    } else {
      navigate('/client/chat/ai')
    }
  }

  const moodDays = data?.counts?.moodLogs ?? 0
  const firstName = user?.fullName?.split(' ').pop() ?? 'bạn'

  return (
    <div className="care-dashboard mx-auto w-full max-w-6xl space-y-8 py-6 sm:py-8">
      <DashboardHero
        dateLabel={now.toLocaleDateString('vi-VN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
        greeting={`${greetingFor(now)}, ${firstName}`}
        nextSession={upcomingSessions[0] ?? null}
      />

      {isCrisis && <CrisisNotice />}

      <ConnectionRequestsBanner />
      <section aria-label="Tổng quan" className="cbt-reveal grid gap-4 sm:grid-cols-3">
        <CounselorTile
          counselor={data?.counselor}
          myThread={myThread}
          pending={createThread.isPending}
          onOpenChat={handleOpenChat}
        />
        <IntakeTile isLoading={isLoading} intake={data?.intake} />
      </section>

      <section aria-labelledby="featured-heading">
        <h2
          id="featured-heading"
          className="mb-4 px-1 text-2xl font-bold text-slate-900 sm:text-3xl"
        >
          Một chút thực hành, mỗi ngày
        </h2>
        <FeaturedTiles />
      </section>

      {(data?.safetyPlan || moodDays > 0) && (
        <section aria-label="Theo dõi" className="cbt-reveal grid gap-4 sm:grid-cols-2">
          {data?.safetyPlan && <SafetyPlanTile plan={data.safetyPlan} />}
          {moodDays > 0 && <MoodTile days={moodDays} />}
        </section>
      )}

      <section aria-labelledby="more-heading" className="cbt-reveal">
        <h2
          id="more-heading"
          className="mb-3 px-1 text-xl font-semibold text-slate-900 sm:text-2xl"
        >
          Khám phá thêm
        </h2>
        <ShortcutList />
      </section>

      <div className="cbt-reveal">
        <UpcomingSessions sessions={upcomingSessions} />
      </div>
    </div>
  )
}
