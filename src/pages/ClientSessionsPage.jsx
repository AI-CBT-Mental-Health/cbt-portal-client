import { CheckCircle2, ChevronRight, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui'
import { formatDateTime } from '@/core/format'
import { useCounselors } from '@/features/counselors/data/useCounselors'
import { useClientSessions } from '@/features/schedule/data/useClientSessions'
import { useNow } from '@/features/schedule/data/useNow'
import { NextSessionHero } from '@/features/schedule/ui/NextSessionHero'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

/**
 * @file ClientSessionsPage — client xem buổi sắp tới, bài tập và lịch sử.
 *
 * Nhân vật chính: buổi hẹn gần nhất, với thời gian còn lại là con số lớn nhất
 * trang (`NextSessionHero`). Bài tập và lịch sử là hai danh sách inset phụ,
 * chia bằng hairline, icon là glyph trần một màu thương hiệu.
 *
 * Dữ liệu lấy từ `useClientSessions` (gom `/schedule/sessions` và
 * `/quizzes/assignments`).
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
  const now = useNow()
  const next = upcoming[0] ?? null

  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 py-6 sm:py-8">
      <ClientPageHeader
        title="Buổi trị liệu"
        description="Lịch buổi hẹn, bài tập và những buổi bạn đã đi qua."
      />

      {isError ? (
        <p className="cbt-surface px-6 py-5 text-sm text-rose-700" role="alert">
          Không tải được dữ liệu buổi hẹn. Vui lòng thử lại sau ít phút.
        </p>
      ) : (
        <>
          {isLoading ? (
            <GroupMessage>Đang tải buổi hẹn…</GroupMessage>
          ) : (
            <NextSessionHero
              session={next}
              counselorName={resolveCounselorName(next?.counselorId, counselors)}
              now={now}
            />
          )}
          <HomeworkGroup isLoading={isLoading} homework={homework} />
          <HistoryGroup isLoading={isLoading} history={history} counselors={counselors} />
        </>
      )}
    </div>
  )
}
