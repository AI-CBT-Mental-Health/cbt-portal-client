import { BookOpenText, CheckCircle2, Circle } from 'lucide-react'
import { useId } from 'react'

import { roadmapState } from '../domain/roadmap'

import { ReviewBadge } from './ReviewBadge'

import { Button } from '@/components/ui/button'

function SegmentedRoadmap({ completedCount, total, percent }) {
  return (
    <div className="mt-8">
      <div
        role="img"
        aria-label={`Đã hoàn thành ${completedCount} trên ${total} buổi (${percent}%)`}
        className="flex gap-1.5"
      >
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
              i < completedCount ? 'bg-brand-600' : 'bg-slate-900/[0.08]'
            }`}
          />
        ))}
      </div>
      <p className="mt-2 text-sm text-slate-600">
        Đã hoàn thành{' '}
        <span className="font-semibold tabular-nums text-slate-900">{completedCount}</span> /{' '}
        <span className="tabular-nums">{total}</span> buổi
      </p>
    </div>
  )
}

function Objectives({ items }) {
  if (!items?.length) return null
  return (
    <ul className="mt-4 space-y-1.5 text-base leading-relaxed text-slate-700" role="list">
      {items.map((o) => (
        <li key={o} className="flex items-start gap-2.5">
          <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-brand-600" aria-hidden="true" />
          {o}
        </li>
      ))}
    </ul>
  )
}

function SessionRow({ session, state, review, onOpen }) {
  const Icon = state === 'done' ? CheckCircle2 : Circle
  // Chỉ buổi đã học / đang học mới mở được — buổi tương lai chưa tới lượt.
  const canOpen = typeof onOpen === 'function' && state !== 'todo'
  return (
    <li
      className="flex items-center gap-3.5 px-4 py-3 sm:px-5"
      aria-current={state === 'current' ? 'step' : undefined}
    >
      <Icon
        className={`h-5 w-5 shrink-0 ${state === 'done' ? 'text-secondary-600' : state === 'current' ? 'text-brand-600' : 'text-slate-300'}`}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span
        className={`min-w-0 flex-1 truncate text-[15px] ${state === 'current' ? 'font-semibold text-slate-900' : state === 'done' ? 'text-slate-600' : 'text-slate-700'}`}
      >
        Buổi {session.number}: {session.title}
      </span>
      {state === 'current' ? (
        <span className="shrink-0 text-xs font-semibold text-brand-700">Hiện tại</span>
      ) : null}
      {canOpen && state === 'done' ? (
        <ReviewBadge review={review} className="hidden sm:inline-flex" />
      ) : null}
      {canOpen ? (
        <Button
          variant="ghost"
          type="button"
          onClick={() => onOpen(session)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
          {state === 'done' ? 'Ôn lại' : 'Học'}
          <span className="sr-only"> buổi {session.number}</span>
        </Button>
      ) : null}
    </li>
  )
}

/**
 * Hero của một chương trình: buổi hiện tại là con số lớn nhất, kèm mục tiêu và
 * thanh tiến độ chia theo từng buổi. Danh sách đầy đủ nằm dưới dạng inset list.
 *
 * Khi truyền `onOpenSession`, buổi đã học có nút "Ôn lại" (kèm badge ghi nhớ
 * từ `reviews`) và buổi hiện tại có nút "Học".
 *
 * @param {{
 *   curriculum: object,
 *   progress: number,
 *   reviews?: Array<{ sessionNumber: number }>,
 *   onOpenSession?: (session: object) => void,
 * }} props
 */
export function CurriculumRoadmap({ curriculum, progress, reviews, onOpenSession }) {
  const sessions = curriculum.sessions || []
  const { total, percent, completedCount, current, isComplete } = roadmapState(sessions, progress)
  const heading = curriculum.shortTitle || curriculum.title
  const titleId = useId()

  return (
    <article aria-labelledby={titleId} className="cbt-surface ed-rise p-6 sm:p-8">
      <p className="text-sm font-semibold text-brand-700">{heading}</p>
      <h2
        id={titleId}
        className="mt-1 text-balance text-xl font-semibold tracking-[-0.01em] text-slate-900"
      >
        {curriculum.title}
      </h2>

      {total > 0 ? (
        <div className="mt-6 flex items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-600">
              {isComplete ? 'Đã hoàn thành' : 'Buổi hiện tại'}
            </p>
            <h3 className="mt-1 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-4xl">
              {isComplete ? 'Bạn đã đi hết lộ trình' : current?.title}
            </h3>
            {!isComplete ? <Objectives items={current?.objectives} /> : null}
          </div>
          <div className="shrink-0 text-right">
            <div
              className={`text-7xl font-bold leading-none tracking-[-0.045em] tabular-nums ${isComplete ? 'text-emerald-600' : 'text-slate-900'}`}
            >
              {isComplete ? total : (current?.number ?? completedCount + 1)}
            </div>
            <div className="mt-2 text-sm text-slate-600">
              {isComplete ? 'buổi đã học' : `trên ${total} buổi`}
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-base text-slate-600">Chương trình này chưa có buổi nào.</p>
      )}

      {total > 0 ? (
        <SegmentedRoadmap completedCount={completedCount} total={total} percent={percent} />
      ) : null}

      {total > 0 ? (
        <ol
          className="mt-6 divide-y divide-slate-900/[0.06] overflow-hidden rounded-2xl bg-slate-50"
          role="list"
          aria-label="Lộ trình các buổi"
        >
          {sessions.map((s, i) => (
            <SessionRow
              key={s.number ?? i}
              session={s}
              state={i < completedCount ? 'done' : s === current ? 'current' : 'todo'}
              review={reviews?.find((r) => r.sessionNumber === s.number)}
              onOpen={onOpenSession}
            />
          ))}
        </ol>
      ) : null}

      {curriculum.techniques?.length > 0 ? (
        <p className="mt-6 text-sm leading-relaxed text-slate-600">
          <span className="font-semibold text-slate-900">Kỹ thuật sẽ học: </span>
          {curriculum.techniques.join(' · ')}
        </p>
      ) : null}
    </article>
  )
}
