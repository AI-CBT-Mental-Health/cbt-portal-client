import { TrendingDown, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'

import { describeChange, formatLongDate } from '../domain/scales'

import { SeveritySpectrum } from './SeveritySpectrum'

import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

const CHANGE_STYLE = {
  down: { Icon: TrendingDown, className: 'text-emerald-700' },
  up: { Icon: TrendingUp, className: 'text-amber-700' },
  flat: { Icon: null, className: 'text-slate-600' },
}

function EmptyResult({ scale, onStart }) {
  return (
    <div className="cbt-surface flex h-full min-w-0 flex-col p-6 sm:p-7">
      <h3 className="text-sm font-semibold text-slate-500">
        {scale.label} · {scale.name}
      </h3>
      <p
        className="mt-4 text-7xl font-bold leading-none tracking-[-0.045em] text-slate-300"
        aria-hidden="true"
      >
        —
      </p>
      <p className="mt-4 text-pretty text-[15px] leading-snug text-slate-600">
        Bạn chưa làm bài này. Kết quả đầu tiên sẽ là mốc để theo dõi những lần sau.
      </p>
      <Button variant="secondary" className="mt-6 self-start" onClick={() => onStart(scale.key)}>
        Làm bài {scale.label}
      </Button>
    </div>
  )
}

/**
 * Latest result for one scale: the score is the hero, the spectrum shows
 * where it sits, and a single sentence says how it moved since last time.
 *
 * @param {object} props
 * @param {object} props.scale
 * @param {{ score: number, assessedAt?: string, crisis?: boolean }[]} props.history - newest first
 * @param {(scaleKey: string) => void} props.onStart
 */
export function ResultCard({ scale, history, onStart }) {
  const latest = history[0]
  if (!latest) return <EmptyResult scale={scale} onStart={onStart} />

  const severity = scale.severity(latest.score)
  const previous = history[1]
  const change = previous ? describeChange(Number(latest.score) - Number(previous.score)) : null
  const changeStyle = change ? CHANGE_STYLE[change.direction] : null

  return (
    <div className="cbt-surface flex h-full min-w-0 flex-col p-6 sm:p-7">
      <div className="flex min-h-10 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-sm font-semibold text-slate-500">
          {scale.label} · {scale.name}
        </h3>
        {latest.assessedAt ? (
          <time dateTime={latest.assessedAt} className="text-sm text-slate-500">
            {formatLongDate(latest.assessedAt)}
          </time>
        ) : null}
      </div>

      <p className="mt-4 flex items-baseline text-7xl font-bold leading-none tracking-[-0.045em] tabular-nums text-slate-900">
        {latest.score}
        <span className="ml-2 text-xl font-medium tracking-normal text-slate-500">
          / {scale.max}
        </span>
      </p>

      <p className="mt-3 flex items-center gap-2 text-xl font-semibold tracking-[-0.01em] text-slate-900">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: severity.color }}
          aria-hidden="true"
        />
        {severity.label}
      </p>

      <div className="mt-5">
        <SeveritySpectrum scale={scale} score={latest.score} />
      </div>

      <p className="mt-5 text-pretty text-[15px] leading-snug text-slate-600">
        {severity.description}
      </p>

      {change ? (
        <p
          className={cn(
            'mt-3 flex items-center gap-1.5 text-sm font-medium',
            changeStyle.className,
          )}
        >
          {changeStyle.Icon ? <changeStyle.Icon className="h-4 w-4" aria-hidden="true" /> : null}
          {change.text}
        </p>
      ) : null}

      {latest.crisis ? (
        <Link
          to="/client/crisis-support"
          className="mt-4 inline-flex min-h-11 items-center self-start rounded-full bg-rose-50 px-4 text-sm font-semibold text-rose-700 ring-1 ring-rose-200 transition-transform duration-100 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
        >
          Cần hỗ trợ ngay
        </Link>
      ) : null}
    </div>
  )
}
