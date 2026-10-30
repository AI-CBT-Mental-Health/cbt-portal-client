import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { counselorInitials, matchTone } from '../domain/matchTone'

import { CompareToggle } from './CompareToggle'

import { formatVND } from '@/core/format'

/** One row of the inset grouped list of counselors. */
export function CounselorRow({ counselor, isFallback = false, isComparing, onToggleCompare }) {
  const c = counselor
  const hasScore = typeof c.matchScore === 'number'
  const tone = matchTone(c.matchScore)
  const firstReason = c.reasons?.[0]
  const subtitle =
    firstReason ?? (isFallback && c.approach ? `${c.title} · ${c.approach}` : c.title)

  return (
    <li
      role="listitem"
      data-testid="counselor-row"
      className="flex items-center gap-3 px-4 py-4 sm:gap-4 sm:px-5"
    >
      <CompareToggle checked={isComparing} onToggle={onToggleCompare} />

      <Link
        to={`/client/counselors/${c.id}`}
        className="flex min-w-0 flex-1 items-center gap-4 transition-opacity duration-100 active:opacity-60"
      >
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600"
          aria-hidden="true"
        >
          {counselorInitials(c.fullName)}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[17px] font-semibold leading-tight text-slate-900">
            {c.fullName}
          </h3>
          <p className="mt-0.5 truncate text-sm text-slate-600">{subtitle}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {c.specialty?.slice(0, 2).join(' · ')}
            {c.crisisCompetent ? (
              <span className="ml-2 font-medium text-rose-700">Xử lý khủng hoảng</span>
            ) : null}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <div className={`text-2xl font-bold leading-none tabular-nums ${tone.text}`}>
            {hasScore ? c.matchScore : '—'}
            {hasScore ? <span className="ml-0.5 text-sm text-slate-400">%</span> : null}
          </div>
          <div className="mt-1 text-xs tabular-nums text-slate-500">
            {formatVND(c.pricePerSession)}
          </div>
        </div>

        <ChevronRight
          className="hidden h-4 w-4 shrink-0 text-slate-300 sm:block"
          aria-hidden="true"
        />
      </Link>
    </li>
  )
}
