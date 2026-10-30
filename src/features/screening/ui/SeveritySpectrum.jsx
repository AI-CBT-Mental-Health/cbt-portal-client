import { useEffect, useState } from 'react'

import { getBandIndex, getMarkerPosition, getSeverityBands } from '../domain/scales'

import { cn } from '@/lib/utils'

/**
 * Severity scale: every band drawn in proportion to its score range, with a
 * marker that glides from 0 to the measured score (a spring-like ease-out).
 * The band the score falls in stays solid; the others recede.
 */
export function SeveritySpectrum({ scale, score }) {
  const bands = getSeverityBands(scale)
  const activeIndex = getBandIndex(scale, score)
  const position = getMarkerPosition(scale, score)
  const [arrived, setArrived] = useState(false)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setArrived(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div
      role="img"
      aria-label={`Thang mức độ ${scale.label}: ${score} trên ${scale.max}, mức ${bands[activeIndex]?.label ?? ''}`}
    >
      <div className="relative flex h-5 items-center">
        <div className="flex h-2.5 w-full gap-[3px]">
          {bands.map((band, index) => (
            <span
              key={band.end}
              className={cn(
                'h-full rounded-full transition-opacity duration-500',
                index === activeIndex ? 'opacity-100' : 'opacity-30',
              )}
              style={{ flexGrow: band.share, flexBasis: 0, backgroundColor: band.color }}
            />
          ))}
        </div>
        <span
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.3),0_0_0_0.5px_rgba(0,0,0,0.08)] transition-[left] duration-[900ms] ease-[var(--ease-soft)]"
          style={{ left: `${arrived ? position : 0}%` }}
        />
      </div>
      <div
        className="mt-2 flex justify-between text-xs tabular-nums text-slate-500"
        aria-hidden="true"
      >
        <span>0</span>
        <span>{scale.max}</span>
      </div>
    </div>
  )
}
