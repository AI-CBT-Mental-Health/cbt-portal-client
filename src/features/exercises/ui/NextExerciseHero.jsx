import { daysUntilDue, dueTone } from '../domain/exercises'

import { SourceBadge } from './SourceBadge'
import { StatusPill } from './StatusPill'

import { formatDate } from '@/core/format'

/** Số ngày chỉ làm "con số lớn" khi đủ nhỏ để đọc ra ý nghĩa; xa hơn thì chỉ hiện ngày. */
const MAX_NUMERAL_DAYS = 99

const TONE = {
  overdue: { numeral: 'text-rose-600', due: 'font-medium text-rose-700' },
  soon: { numeral: 'text-amber-600', due: 'font-medium text-amber-700' },
  later: { numeral: 'text-slate-900', due: 'text-slate-600' },
  none: { numeral: 'text-slate-900', due: 'text-slate-600' },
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
        aria-label={`Đã hoàn thành ${done} trên ${total} bài`}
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
        <span className="tabular-nums">{total}</span> bài
      </p>
    </div>
  )
}

/**
 * Hero của trang Bài tập: bài cần làm tiếp theo, với số ngày còn lại là con số
 * lớn nhất trên màn hình. Không có nút hành động vì FE chưa có luồng nộp bài;
 * thêm nút không làm gì sẽ lừa người dùng.
 *
 * @param {{
 *   next: object | null,
 *   done: number,
 *   total: number,
 *   now?: Date,
 * }} props `next` là bài đầu tiên cần làm, null khi đã xong hết.
 */
export function NextExerciseHero({ next, done, total, now }) {
  if (total === 0) return null

  if (!next) {
    return (
      <section aria-labelledby="exercise-hero-title" className="cbt-surface ed-rise p-6 sm:p-8">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-emerald-700">Hoàn tất</p>
            <h2
              id="exercise-hero-title"
              className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-4xl"
            >
              Bạn đã làm xong mọi bài tập
            </h2>
            <p className="mt-3 text-pretty text-base leading-relaxed text-slate-600">
              Bài mới sẽ xuất hiện ở đây sau buổi trị liệu tiếp theo.
            </p>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-7xl font-bold leading-none tracking-[-0.045em] tabular-nums text-emerald-600">
              {done}
            </div>
            <div className="mt-2 text-sm text-slate-600">bài đã nộp</div>
          </div>
        </div>
        <SegmentedProgress done={done} total={total} />
      </section>
    )
  }

  const days = daysUntilDue(next.dueDate, now)
  const tone = dueTone(days)

  return (
    <section aria-labelledby="exercise-hero-title" className="cbt-surface ed-rise p-6 sm:p-8">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-brand-700">
              {typeof next.sessionNumber === 'number'
                ? `Bài tiếp theo · Buổi ${next.sessionNumber}`
                : 'Bài tiếp theo'}
            </p>
            <SourceBadge source={next.source} />
            <StatusPill status={next.status} />
          </div>
          <h2
            id="exercise-hero-title"
            className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-4xl"
          >
            {next.title}
          </h2>
          {next.description ? (
            <p className="mt-3 line-clamp-3 text-pretty text-base leading-relaxed text-slate-600">
              {next.description}
            </p>
          ) : null}
          <p className={`mt-3 text-sm ${TONE[tone].due}`}>
            {next.dueDate
              ? `${days < 0 ? 'Quá hạn' : 'Hạn'} ${formatDate(next.dueDate)}`
              : 'Không có hạn'}
          </p>
        </div>
        {days === null ? null : <Numeral days={days} tone={tone} />}
      </div>
      <SegmentedProgress done={done} total={total} />
    </section>
  )
}
