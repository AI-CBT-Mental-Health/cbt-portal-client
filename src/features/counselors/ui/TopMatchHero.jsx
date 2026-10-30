import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { counselorInitials, matchTone } from '../domain/matchTone'

import { CompareToggle } from './CompareToggle'

import { formatVND } from '@/core/format'

/**
 * The protagonist of the counselors page: the best match, with its score as
 * the largest thing on screen. Wrapped in a one-item list so assistive tech
 * announces it like the rest of the ranked results.
 */
export function TopMatchHero({ counselor, isComparing, onToggleCompare }) {
  const c = counselor
  const tone = matchTone(c.matchScore)
  const reasons = (c.reasons ?? []).slice(0, 3)

  return (
    <ol role="list" aria-label="Tham vấn viên phù hợp nhất">
      <li
        role="listitem"
        data-testid="counselor-row"
        className="cbt-surface ed-rise relative p-6 sm:p-8"
      >
        <div className="absolute right-5 top-5 sm:right-7 sm:top-7">
          <CompareToggle checked={isComparing} onToggle={onToggleCompare} />
        </div>

        <p className="text-sm font-semibold text-brand-700">Phù hợp nhất với bạn</p>

        <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl font-semibold text-slate-600"
              aria-hidden="true"
            >
              {counselorInitials(c.fullName)}
            </div>
            <div className="min-w-0">
              <h2 className="text-balance text-2xl font-bold leading-tight tracking-[-0.02em] text-slate-900 sm:text-3xl">
                {c.fullName}
              </h2>
              <p className="mt-0.5 text-[15px] text-slate-600">{c.title}</p>
            </div>
          </div>

          <div className={`shrink-0 sm:text-right ${tone.text}`}>
            <div className="text-7xl font-bold leading-none tracking-[-0.045em] tabular-nums">
              {c.matchScore}
              <span className="ml-1 text-3xl font-semibold text-slate-400">%</span>
            </div>
            <div className="mt-1 text-sm text-slate-500">Mức phù hợp</div>
          </div>
        </div>

        {reasons.length > 0 ? (
          <ul className="mt-6 space-y-1.5" role="list">
            {reasons.map((reason) => (
              <li key={reason} className="flex items-baseline gap-2.5 text-[15px] text-slate-700">
                <span
                  className={`inline-block h-1.5 w-1.5 shrink-0 -translate-y-0.5 rounded-full ${tone.dot}`}
                  aria-hidden="true"
                />
                {reason}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/[0.06] pt-5">
          <div className="text-[15px] font-semibold tabular-nums text-slate-900">
            {formatVND(c.pricePerSession)}
            <span className="ml-1 text-sm font-normal text-slate-500">/ buổi</span>
          </div>
          <Link
            to={`/client/counselors/${c.id}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-transform duration-100 active:scale-[0.97]"
          >
            Xem hồ sơ
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </li>
    </ol>
  )
}
