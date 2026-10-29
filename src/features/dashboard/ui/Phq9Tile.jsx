import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { severityColor, severityLabel } from '@/core/format'

const MAX_SCORE = 27
const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** Ring gauge that draws itself from empty to the measured score. */
function Gauge({ score, color, label }) {
  const filled = Math.min(Math.max(score, 0), MAX_SCORE) / MAX_SCORE
  return (
    <div className="relative mx-auto h-36 w-36">
      <svg
        viewBox="0 0 120 120"
        className="h-full w-full -rotate-90"
        role="img"
        aria-label={`PHQ-9: ${score} trên ${MAX_SCORE}, mức ${label}`}
      >
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          className="stroke-slate-100"
        />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          stroke={color}
          strokeDasharray={CIRCUMFERENCE}
          className="ed-ring"
          style={{
            '--ring-from': CIRCUMFERENCE,
            '--ring-to': CIRCUMFERENCE * (1 - filled),
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="text-4xl font-bold leading-none tracking-[-0.03em] tabular-nums"
          style={{ color }}
        >
          {score}
        </span>
        <span className="mt-1 text-xs font-medium text-slate-500">/ {MAX_SCORE}</span>
      </div>
    </div>
  )
}

export function Phq9Tile({ isLoading, score, severity }) {
  const color = severityColor(severity?.level)
  const label = severityLabel(severity?.level)
  return (
    <div className="cbt-surface flex flex-col justify-between gap-5 p-6">
      <div className="text-xs font-semibold text-slate-500">PHQ-9 gần nhất</div>

      {isLoading ? (
        <div
          className="mx-auto h-36 w-36 animate-pulse rounded-full bg-slate-100"
          aria-hidden="true"
        />
      ) : score == null ? (
        <div className="mx-auto flex h-36 w-36 flex-col items-center justify-center rounded-full border-[10px] border-slate-100">
          <span className="text-3xl font-bold text-slate-300">—</span>
          <span className="mt-1 text-xs text-slate-600">Chưa có kết quả</span>
        </div>
      ) : (
        <Gauge score={score} color={color} label={label} />
      )}

      <div className="flex items-center justify-between gap-3">
        {score != null && !isLoading ? (
          <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: color }}
              aria-hidden="true"
            />
            {label}
          </span>
        ) : (
          <span />
        )}
        <Link to="/client/screening" className="cbt-action">
          Xem chi tiết
          <ChevronRight aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}
