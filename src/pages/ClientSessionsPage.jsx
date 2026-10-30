import { CheckCircle2, ChevronRight, Clock, FileText, Video } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge, Button } from '@/components/ui'
import { EditorialHero } from '@/components/ui/editorial'
import { formatDateTime } from '@/core/format'
import { useCounselors } from '@/features/counselors/data/useCounselors'
import { useClientSessions } from '@/features/schedule/data/useClientSessions'

/**
 * @file ClientSessionsPage — client xem sessions sắp tới + lịch sử + homework.
 *
 * Dữ liệu lấy từ hook `useClientSessions` (gom `/schedule/sessions` và
 * `/quizzes/assignments`), không còn mảng hard-code.
 *
 * Layout theo Apple: mỗi nhóm là một `.cbt-surface` chứa danh sách chia bằng
 * hairline, icon là glyph trần một màu thương hiệu (không ô màu từng dòng).
 * Nhãn nhóm là `h2` nên thứ bậc h1 → h2 không nhảy cấp.
 */

function resolveCounselorName(counselorId, counselors) {
  if (!counselorId || !counselors) return 'Tham vấn viên'
  const found = counselors.find((c) => c.id === counselorId)
  return found?.fullName || 'Tham vấn viên'
}

function GroupHeading({ eyebrow, title }) {
  return (
    <div className="mb-3 px-1">
      <p className="text-sm font-semibold text-brand-700">{eyebrow}</p>
      <h2 className="text-xl font-semibold tracking-[-0.01em] text-slate-900">{title}</h2>
    </div>
  )
}

function GroupMessage({ children }) {
  return <div className="cbt-surface px-6 py-8 text-center text-sm text-slate-600">{children}</div>
}

/** Apple Calendar style date tile: month on top, day number below. */
function DateTile({ iso }) {
  const date = new Date(iso)
  return (
    <div
      className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-slate-100"
      aria-hidden="true"
    >
      <span className="text-[11px] font-semibold leading-none text-brand-700">
        {date.toLocaleDateString('vi-VN', { month: 'short' })}
      </span>
      <span className="mt-0.5 text-xl font-semibold leading-none text-slate-900 tabular-nums">
        {date.toLocaleDateString('vi-VN', { day: '2-digit' })}
      </span>
    </div>
  )
}

function UpcomingGroup({ isLoading, upcoming, counselors }) {
  return (
    <section aria-label="Buổi tiếp theo" className="cbt-reveal">
      <GroupHeading eyebrow="Sắp tới" title="Buổi tiếp theo" />
      {isLoading ? (
        <GroupMessage>Đang tải buổi hẹn…</GroupMessage>
      ) : upcoming.length === 0 ? (
        <GroupMessage>Bạn chưa có buổi hẹn sắp tới.</GroupMessage>
      ) : (
        <ul className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
          {upcoming.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-4 px-4 py-4 sm:px-5">
              <DateTile iso={s.scheduledAt} />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[15px] font-semibold text-slate-900">
                  Buổi {s.sessionNumber ?? '?'}: {s.title || 'Buổi trị liệu'}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {formatDateTime(s.scheduledAt)}
                  </span>
                  <span>với {resolveCounselorName(s.counselorId, counselors)}</span>
                </div>
              </div>
              <Button variant="brand">
                <Video className="h-4 w-4" aria-hidden="true" /> Tham gia
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function HomeworkGroup({ isLoading, homework }) {
  return (
    <section aria-label="Bài tập cần hoàn thành" className="cbt-reveal">
      <GroupHeading eyebrow="Bài tập" title="Bài tập cần hoàn thành" />
      {isLoading ? (
        <GroupMessage>Đang tải bài tập…</GroupMessage>
      ) : homework.length === 0 ? (
        <GroupMessage>Bạn không có bài tập nào đang chờ.</GroupMessage>
      ) : (
        <ul className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
          {homework.map((hw) => (
            <li key={hw.id}>
              <Link
                to="/client/exercises"
                className="group flex min-h-14 items-center gap-3.5 px-4 py-3 transition-colors duration-150 hover:bg-slate-900/[0.035] active:bg-slate-900/[0.06] sm:px-5"
              >
                <FileText
                  className="h-5 w-5 shrink-0 text-brand-700"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium text-slate-900">
                    {hw.quizTitle || hw.title || 'Bài tập'}
                  </span>
                  <span className="block truncate text-xs text-slate-600">
                    Hạn: {hw.dueDate ? formatDateTime(hw.dueDate) : '—'}
                  </span>
                </span>
                <Badge variant="info">Đang làm</Badge>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-slate-300 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function HistoryGroup({ isLoading, history, counselors }) {
  return (
    <section aria-label="Các buổi đã hoàn thành" className="cbt-reveal">
      <GroupHeading eyebrow="Lịch sử" title="Các buổi đã hoàn thành" />
      {isLoading ? (
        <GroupMessage>Đang tải lịch sử…</GroupMessage>
      ) : history.length === 0 ? (
        <GroupMessage>Bạn chưa có buổi học nào hoàn thành.</GroupMessage>
      ) : (
        <ul className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
          {history.map((s) => (
            <li key={s.id} className="flex items-center gap-3.5 px-4 py-3 sm:px-5">
              <CheckCircle2
                className="h-5 w-5 shrink-0 text-secondary-600"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-medium text-slate-900">
                  Buổi {s.sessionNumber ?? '?'}
                </div>
                <div className="truncate text-xs text-slate-600">
                  {formatDateTime(s.scheduledAt)} • với{' '}
                  {resolveCounselorName(s.counselorId, counselors)}
                </div>
              </div>
              <Link to="/client/exercises" className="cbt-action">
                Xem lại
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function ClientSessionsPage() {
  const { upcoming, history, homework, isLoading, isError } = useClientSessions()
  const { data: counselorsData } = useCounselors()
  const counselors = counselorsData?.counselors || []

  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 py-6 sm:py-8">
      <EditorialHero
        title="Buổi trị liệu"
        em="của tôi"
        description="Quản lý lịch buổi hẹn, xem lịch sử và hoàn thành bài tập."
      />

      {isError ? (
        <p className="cbt-surface px-6 py-5 text-sm text-rose-700" role="alert">
          Không tải được dữ liệu buổi hẹn. Vui lòng thử lại sau ít phút.
        </p>
      ) : (
        <>
          <UpcomingGroup isLoading={isLoading} upcoming={upcoming} counselors={counselors} />
          <HomeworkGroup isLoading={isLoading} homework={homework} />
          <HistoryGroup isLoading={isLoading} history={history} counselors={counselors} />
        </>
      )}
    </div>
  )
}
