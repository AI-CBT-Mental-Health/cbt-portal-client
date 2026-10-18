import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'

import {
  Badge,
  Button,
  Card,
  CardContent,
} from '@/components/ui'
import { formatDateTime, severityColor, severityLabel } from '@/core/format'
import { useChatThreads, useCreateThread } from '@/features/chat/data/useChatSocket'
import { ConnectionRequestsBanner } from '@/features/connection-requests/ui/ConnectionRequestsBanner'
import { useClientDashboard } from '@/features/dashboard/data/useDashboard'
import { phq9SeverityFromScore } from '@/features/phq9/domain/scoring'
import { useScheduleSessions } from '@/features/schedule/data/useSchedule'
import { getCurrentUser } from '@/stores/authStore'

/**
 * @file ClientDashboardPage — entry point của client.
 *
 * Single-column editorial flow: mỗi section là 1 block typography với divider
 * thay vì Card wrapper. Mục tiêu: landing page cảm thấy như "cuốn sổ tay cá nhân"
 * chứ không phải dashboard AI-generated.
 *
 * Dữ liệu từ: `GET /dashboard/client`, `GET /schedule/sessions`,
 * `GET /chat/threads`.
 */
export function ClientDashboardPage() {
  const user = getCurrentUser()
  const navigate = useNavigate()
  const { data, isLoading, isError } = useClientDashboard()
  const { sessions } = useScheduleSessions()
  const { data: chatData } = useChatThreads()
  const createThread = useCreateThread()

  // PHQ-9 mới nhất. BE trả `phq9History` mới nhất trước.
  const latestPhq9 = data?.phq9History?.[0]
  const phq9Score = latestPhq9?.score ?? null
  const phq9Severity = phq9Score != null ? phq9SeverityFromScore(phq9Score) : null

  // Phiên sắp tới — lọc tương lai, sort ASC, giới hạn 3.
  const upcomingSessions = (sessions || [])
    .filter((s) => new Date(s.scheduledAt) >= new Date() && s.status !== 'cancelled')
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
    .slice(0, 3)

  // Crisis: câu 9 ưu tiên hơn tổng điểm.
  const isCrisis =
    latestPhq9?.crisis === true || (phq9Score != null && phq9Score >= 15)

  // Thread chat — Phase 11: AI chat ở /client/chat/ai, inbox ở /client/chat.
  // handleOpenChat mở THREAD cụ thể với TVV (deep-link vào inbox).
  const myThread = (chatData?.threads || [])[0] || null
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

  return (
    <div className="relative">
      {/* Shared animations */}
      <style>{`
        @keyframes ed-rise {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ed-fade {
          from { opacity: 0; } to { opacity: 1; }
        }
        .ed-rise { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade { animation: ed-fade 0.6s ease-out both; }
        .ed-divider {
          background: linear-gradient(to bottom,
            transparent 0,
            rgba(15,23,42,0.08) 12%,
            rgba(15,23,42,0.08) 88%,
            transparent 100%);
        }
        @keyframes ed-pulse {
          0%, 100% { opacity: 0.7; }
          50%       { opacity: 1; }
        }
        .ed-pulse { animation: ed-pulse 2s ease-in-out infinite; }
      `}</style>

      <div className="mx-auto max-w-4xl">
        {/* ─── Welcome ─── */}
        <section className="ed-rise pb-8">
          <div className="mb-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
            <span className="h-px w-6 bg-slate-400" />
            <span>Xin chào</span>
          </div>

          <h1
            className="text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Chào {user?.fullName?.split(' ').pop() ?? 'bạn'},
            <br />
            <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
              hành trình
            </em>{' '}
            hôm nay.
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <Link
              to="/client/mood"
              className="group inline-flex items-center gap-2 border-b-2 border-slate-900 pb-0.5 text-[15px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
            >
              Ghi mood hôm nay
              <svg className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </Link>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <Link
              to="/client/screening"
              className="text-[15px] text-slate-500 transition hover:text-slate-900"
            >
              Xem điểm sàng lọc
            </Link>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <Link
              to="/client/chat/ai"
              className="text-[15px] text-slate-500 transition hover:text-slate-900"
            >
              Bắt đầu trò chuyện
            </Link>
          </div>
        </section>

        {/* ─── Crisis banner ─── */}
        {isCrisis && (
          <section className="ed-fade mt-6 border-l-4 border-rose-500 bg-rose-50/70 px-5 py-4" style={{ animationDelay: '100ms' }}>
            <p className="text-[13px] font-medium text-rose-800">
              Điểm PHQ-9 của bạn ở mức cần được hỗ trợ thêm.{' '}
              Nếu bạn đang gặp khó khăn, hãy gọi{' '}
              <a href="tel:111" className="font-bold underline underline-offset-2">111</a>{' '}
              (khủng hoảng tâm lý, 24/7) hoặc{' '}
              <a href="tel:115" className="font-bold underline underline-offset-2">115</a>{' '}
              (cấp cứu).
            </p>
          </section>
        )}

        {/* ─── Connection requests ─── */}
        <section className="ed-fade mt-8" style={{ animationDelay: '150ms' }}>
          <ConnectionRequestsBanner />
        </section>

        {/* ─── Counselor + PHQ-9 ─── */}
        <section className="ed-fade mt-10 border-y border-slate-200 py-8" style={{ animationDelay: '200ms' }}>
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
            {/* Counselor */}
            {data?.counselor ? (
              <div className="flex-1">
                <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
                  Tham vấn viên
                </div>
                <div className="mt-3 flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-[17px] font-medium text-slate-900" style={{ fontFamily: 'var(--font-serif)' }}>
                      {data.counselor.title} {data.counselor.fullName}
                    </div>
                    <div className="mt-0.5 text-[13px] text-slate-500">
                      {data.counselor.specialty || 'Đang đồng hành cùng bạn'}
                    </div>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button
                    variant="brand"
                    onClick={handleOpenChat}
                    disabled={createThread.isPending}
                  >
                    {myThread ? 'Mở chat' : createThread.isPending ? 'Đang mở…' : 'Bắt đầu chat'}
                  </Button>
                  <span className="flex items-center gap-1.5 text-[12px] text-slate-500">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 ed-pulse" />
                    Đã kết nối
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex-1">
                <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
                  Tham vấn viên
                </div>
                <p className="mt-3 text-[15px] leading-relaxed text-slate-500">
                  Bạn chưa được kết nối với tham vấn viên. Hệ thống sẽ tự động ghép khi có vị trí phù hợp.
                </p>
              </div>
            )}

            {/* PHQ-9 stat */}
            <div className="shrink-0 sm:text-right">
              <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
                PHQ-9 gần nhất
              </div>
              {isLoading ? (
                <div className="mt-2 h-10 w-16 animate-pulse rounded bg-slate-100" />
              ) : phq9Score == null ? (
                <div className="mt-2 text-[28px] font-medium text-slate-300 tabular-nums" style={{ fontFamily: 'var(--font-serif)' }}>
                  —
                </div>
              ) : (
                <div className="mt-2 text-right">
                  <div
                    className="text-[42px] font-medium leading-none text-slate-900 tabular-nums"
                    style={{ fontFamily: 'var(--font-serif)', color: severityColor(phq9Severity?.level) }}
                  >
                    {phq9Score}
                    <span className="ml-1 text-base text-slate-400">/ 27</span>
                  </div>
                  <div className="mt-1 flex items-center justify-end gap-2">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: severityColor(phq9Severity?.level) }}
                    />
                    <span className="text-[13px] font-medium text-slate-700">
                      {severityLabel(phq9Severity?.level)}
                    </span>
                  </div>
                </div>
              )}
              <Link
                to="/client/screening"
                className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-brand-600 transition hover:text-brand-800"
              >
                Xem chi tiết →
              </Link>
            </div>
          </div>
        </section>

        {/* ─── Quick nav ─── */}
        <section className="ed-fade mt-10" style={{ animationDelay: '300ms' }}>
          <div className="mb-5 flex items-baseline justify-between border-b border-slate-200 pb-2">
            <h2
              className="text-[28px] font-medium leading-[1.1] tracking-[-0.015em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Điều bạn có thể làm
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { to: '/client/screening', label: 'Làm lại sàng lọc', sub: 'GAD-7 · PHQ-9', accent: '#0d9488' },
              { to: '/client/mood', label: 'Ghi mood hôm nay', sub: 'Nhật ký cảm xúc', accent: '#0891b2' },
              { to: '/client/chat/ai', label: 'Trò chuyện với AI', sub: 'Tự động, 24/7', accent: '#7c3aed' },
              { to: '/client/articles', label: 'Đọc bài viết', sub: 'Giáo dục tâm lý', accent: '#db2777' },
              { to: '/client/quizzes', label: 'Quiz của tôi', sub: 'Kiểm tra hiểu biết', accent: '#d97706' },
              { to: '/client/curriculum', label: 'Chương trình CBT', sub: 'Bài tập hàng tuần', accent: '#059669' },
            ].map((item, i) => (
              <Link
                key={item.to}
                to={item.to}
                className="ed-rise group flex items-center gap-4 border-b border-slate-200 pb-4 transition hover:border-brand-400"
                style={{ animationDelay: `${300 + i * 50}ms` }}
              >
                {/* Accent dot */}
                <span
                  className="h-2 w-2 shrink-0 rounded-full transition-transform group-hover:scale-150"
                  style={{ backgroundColor: item.accent }}
                  aria-hidden="true"
                />
                <div>
                  <div className="text-[15px] font-medium text-slate-900 transition group-hover:text-brand-700">
                    {item.label}
                  </div>
                  <div className="text-[12px] text-slate-400">{item.sub}</div>
                </div>
                <svg
                  className="ml-auto h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600"
                  viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                >
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </Link>
            ))}
          </div>
        </section>

        {/* ─── Safety plan + Mood ─── */}
        {(data?.safetyPlan || (data?.counts?.moodLogs ?? 0) > 0) && (
          <section className="ed-fade mt-10 border-y border-slate-200 py-8" style={{ animationDelay: '400ms' }}>
            <div className="mb-5 flex items-baseline justify-between">
              <h2
                className="text-[28px] font-medium leading-[1.1] tracking-[-0.015em] text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Theo dõi
              </h2>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              {data?.safetyPlan && (
                <div className="ed-rise" style={{ animationDelay: '420ms' }}>
                  <div className="flex items-center justify-between">
                    <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                      Safety Plan
                    </div>
                    <span
                      className={`text-[12px] font-medium ${
                        data.safetyPlan.completionPercent >= 100
                          ? 'text-emerald-600'
                          : 'text-amber-600'
                      }`}
                    >
                      {data.safetyPlan.completionPercent}%
                    </span>
                  </div>
                  {/* Progress bar */}
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-600 transition-all duration-700"
                      style={{ width: `${data.safetyPlan.completionPercent}%` }}
                    />
                  </div>
                  <p className="mt-3 text-[13px] text-slate-500">
                    {data.safetyPlan.completionPercent >= 100
                      ? 'Đã hoàn thành.'
                      : `Cập nhật lần cuối ${formatDateTime(data.safetyPlan.updatedAt)}`}
                  </p>
                  {data.safetyPlan.completionPercent < 100 && (
                    <Link
                      to="/client/crisis-support"
                      className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-800"
                    >
                      Hoàn thiện kế hoạch →
                    </Link>
                  )}
                </div>
              )}

              {(data?.counts?.moodLogs ?? 0) > 0 && (
                <div className="ed-rise" style={{ animationDelay: '440ms' }}>
                  <div className="flex items-center justify-between">
                    <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                      Mood log
                    </div>
                    <span className="text-[12px] font-medium text-brand-600">
                      {data.counts.moodLogs} ngày
                    </span>
                  </div>
                  <p className="mt-3 text-[13px] leading-relaxed text-slate-500">
                    Bạn đã ghi {data.counts.moodLogs} ngày. Ghi thường xuyên giúp tham vấn viên hiểu bạn hơn.
                  </p>
                  <Link
                    to="/client/mood"
                    className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-800"
                  >
                    Mở nhật ký →
                  </Link>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ─── Upcoming sessions ─── */}
        <section className="ed-fade mt-10" style={{ animationDelay: '480ms' }}>
          <div className="mb-5 flex items-baseline justify-between border-b border-slate-200 pb-2">
            <h2
              className="text-[28px] font-medium leading-[1.1] tracking-[-0.015em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Phiên sắp tới
            </h2>
            {upcomingSessions.length > 0 && (
              <Link
                to="/client/sessions"
                className="text-[12px] font-medium text-slate-500 transition hover:text-slate-900"
              >
                Xem tất cả →
              </Link>
            )}
          </div>

          {upcomingSessions.length === 0 ? (
            <p className="py-6 text-[15px] text-slate-400">
              Chưa có buổi hẹn nào sắp tới.
            </p>
          ) : (
            <ol className="divide-y divide-slate-200">
              {upcomingSessions.map((s, i) => (
                <li
                  key={s.id}
                  className="ed-rise flex items-center justify-between py-5"
                  style={{ animationDelay: `${500 + i * 60}ms` }}
                >
                  <div>
                    <div
                      className="text-[16px] font-medium text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {s.title}
                    </div>
                    <div className="mt-1 text-[13px] text-slate-500">
                      {formatDateTime(s.scheduledAt)}
                      {s.duration ? ` · ${s.duration} phút` : ''}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                      {s.duration} phút
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}
