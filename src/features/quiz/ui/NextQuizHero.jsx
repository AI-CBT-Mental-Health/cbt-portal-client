import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui'
import { formatDate } from '@/core/format'
import { daysUntilDue, dueTone } from '@/features/exercises/domain/exercises'

const MAX_NUMERAL_DAYS = 99

const TONE = {
  overdue: { numeral: 'text-rose-600', due: 'font-medium text-rose-700' },
  soon: { numeral: 'text-amber-600', due: 'font-medium text-amber-700' },
  later: { numeral: 'text-slate-900', due: 'text-slate-600' },
  none: { numeral: 'text-slate-900', due: 'text-slate-600' },
}

const STATUS_BADGE = {
  assigned: { label: 'Chưa làm', variant: 'warning' },
  in_progress: { label: 'Đang làm', variant: 'info' },
  completed: { label: 'Hoàn thành', variant: 'success' },
}

function Numeral({ days, tone }) {
  const abs = Math.abs(days)
  if (abs > MAX_NUMERAL_DAYS) return null
  const label = days < 0 ? 'ngày quá hạn' : days === 0 ? 'hạn là hôm nay' : 'ngày còn lại'
  return (
    <div className="shrink-0 text-right">
      <div
        className={`text-7xl font-bold leading-none tracking-[-0.045em] tabular-nums ${TONE[tone].numeral}`}
      >
        {days === 0 ? '0' : abs}
      </div>
      <div className="mt-2 text-sm text-slate-600">{label}</div>
    </div>
  )
}

function SegmentedProgress({ done, total }) {
  return (
    <div className="mt-8">
      <div
        role="img"
        aria-label={`Đã hoàn thành ${done} trên ${total} quiz`}
        className="flex gap-1.5"
      >
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
              i < done ? 'bg-brand-600' : 'bg-slate-900/[0.08]'
            }`}
          />
        ))}
      </div>
      <p className="mt-2 text-sm text-slate-600">
        Đã hoàn thành <span className="font-semibold tabular-nums text-slate-900">{done}</span> /{' '}
        <span className="tabular-nums">{total}</span> quiz
      </p>
    </div>
  )
}

/**
 * Hero của trang Quiz: quiz cần làm tiếp theo, số ngày còn lại là con số lớn
 * nhất. Nút hành động dẫn thẳng vào bài làm vì luồng làm bài đã có.
 *
 * @param {{ next: object | null, done: number, total: number, now?: Date }} props
 */
export function NextQuizHero({ next, done, total, now }) {
  if (total === 0) return null

  if (!next) {
    return (
      <section aria-labelledby="quiz-hero-title" className="cbt-surface ed-rise p-6 sm:p-8">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-emerald-700">Hoàn tất</p>
            <h2
              id="quiz-hero-title"
              className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-4xl"
            >
              Bạn đã làm xong mọi quiz
            </h2>
            <p className="mt-3 text-pretty text-base leading-relaxed text-slate-600">
              Quiz mới sẽ xuất hiện ở đây khi tham vấn viên giao thêm.
            </p>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-7xl font-bold leading-none tracking-[-0.045em] tabular-nums text-emerald-600">
              {done}
            </div>
            <div className="mt-2 text-sm text-slate-600">quiz đã nộp</div>
          </div>
        </div>
        <SegmentedProgress done={done} total={total} />
      </section>
    )
  }

  const days = daysUntilDue(next.dueDate, now)
  const tone = dueTone(days)
  const started = next.status === 'in_progress'

  return (
    <section aria-labelledby="quiz-hero-title" className="cbt-surface ed-rise p-6 sm:p-8">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-brand-700">
            {started ? 'Làm tiếp' : 'Quiz tiếp theo'}
          </p>
          <h2
            id="quiz-hero-title"
            className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-4xl"
          >
            {next.quizTitle}
          </h2>
          <p className={`mt-3 text-sm ${TONE[tone].due}`}>
            {next.dueDate
              ? `${days < 0 ? 'Quá hạn' : 'Hạn'} ${formatDate(next.dueDate)}`
              : 'Không có hạn'}
          </p>
        </div>
        {days === null ? null : <Numeral days={days} tone={tone} />}
      </div>
      <Link
        to={
          next.courseId
            ? `/client/sessions/courses/${encodeURIComponent(next.courseId)}?tab=mine&sessionNumber=${next.sessionId || 1}&assignmentId=${encodeURIComponent(next.id)}`
            : '/client/sessions?tab=mine'
        }
        className="cbt-action mt-6"
      >
        {started ? 'Tiếp tục làm bài' : 'Bắt đầu làm bài'}
        <ChevronRight aria-hidden="true" />
      </Link>
      <SegmentedProgress done={done} total={total} />
    </section>
  )
}

export function QuizStatusBadge({ status, overdue }) {
  const s = overdue
    ? { label: 'Quá hạn', variant: 'danger' }
    : STATUS_BADGE[status] || STATUS_BADGE.assigned
  return (
    <Badge variant={s.variant} className="shrink-0">
      {s.label}
    </Badge>
  )
}
