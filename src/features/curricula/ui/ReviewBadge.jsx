import { describeReview } from '../domain/sessionStudy'

import { cn } from '@/lib/utils'

const TONE_CLASS = {
  due: 'bg-amber-100 text-amber-800',
  ok: 'bg-emerald-50 text-emerald-700',
  new: 'bg-slate-100 text-slate-600',
}

/**
 * Badge trạng thái ghi nhớ của một buổi (FSRS).
 *
 * @param {{ review?: object, className?: string }} props
 */
export function ReviewBadge({ review, className }) {
  const { tone, label, percent } = describeReview(review)
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
        TONE_CLASS[tone],
        className,
      )}
    >
      {label}
      {percent !== null ? <span className="tabular-nums opacity-80">· nhớ {percent}%</span> : null}
    </span>
  )
}
