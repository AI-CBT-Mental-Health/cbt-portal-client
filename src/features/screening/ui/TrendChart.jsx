import { useEffect, useRef, useState } from 'react'

import { formatLongDate, getSeverityBands } from '../domain/scales'

const HEIGHT = 176
const PAD_X = 28
const PAD_TOP = 28
const PAD_BOTTOM = 14
const DEFAULT_WIDTH = 600

/**
 * Score history as a line over faint severity bands, so a glance shows both
 * the direction of travel and which range each measurement landed in.
 * Drawn in real pixels (measured width) to keep dots and text undistorted.
 *
 * @param {object} props
 * @param {object} props.scale
 * @param {{ score: number, assessedAt?: string }[]} props.points - oldest first, at least 2
 */
export function TrendChart({ scale, points }) {
  const containerRef = useRef(null)
  const [width, setWidth] = useState(DEFAULT_WIDTH)

  useEffect(() => {
    const element = containerRef.current
    if (!element || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(Math.round(entry.contentRect.width), 1))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM
  const stepX = (width - PAD_X * 2) / (points.length - 1)
  const toY = (value) =>
    PAD_TOP + (1 - Math.min(Math.max(Number(value) || 0, 0), scale.max) / scale.max) * plotHeight

  const coords = points.map((point, index) => ({
    x: PAD_X + index * stepX,
    y: toY(point.score),
    score: point.score,
    color: scale.severity(point.score).color,
  }))
  const path = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ')

  const bands = getSeverityBands(scale).map((band, index, all) => {
    const lower = index === 0 ? 0 : all[index - 1].end + 1
    const upper = Math.min(band.end + 1, scale.max)
    return { ...band, top: toY(upper), height: toY(lower) - toY(upper) }
  })

  const summary = points.map((p) => p.score).join(', ')

  return (
    <div ref={containerRef}>
      <div className="overflow-hidden rounded-2xl">
        <svg
          width={width}
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          role="img"
          aria-label={`Biểu đồ điểm ${scale.label} theo thời gian: ${summary}`}
          className="block"
        >
          {bands.map((band) => (
            <rect
              key={band.end}
              x={0}
              y={band.top}
              width={width}
              height={Math.max(band.height, 0)}
              fill={band.color}
              fillOpacity={0.1}
            />
          ))}
          <path
            d={path}
            pathLength="1"
            fill="none"
            stroke="var(--color-brand-600)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1"
            className="ed-ring"
            style={{ '--ring-from': 1, '--ring-to': 0 }}
          />
          {coords.map((c, index) => {
            const isLast = index === coords.length - 1
            return (
              <g
                key={`${c.x}-${index}`}
                className="ed-fade"
                style={{ animationDelay: `${500 + index * 60}ms` }}
              >
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isLast ? 6.5 : 5}
                  fill={isLast ? c.color : '#fff'}
                  stroke={c.color}
                  strokeWidth="2.5"
                />
                <text
                  x={c.x}
                  y={c.y - 13}
                  textAnchor="middle"
                  className="fill-slate-700 text-[12px] font-semibold"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {c.score}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="mt-2 flex justify-between text-xs text-slate-500">
        <span>{formatLongDate(points[0]?.assessedAt)}</span>
        <span>{formatLongDate(points[points.length - 1]?.assessedAt)}</span>
      </div>
    </div>
  )
}
