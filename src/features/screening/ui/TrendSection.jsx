import { useState } from 'react'

import { describeChange, MAX_TREND_POINTS, SCALES } from '../domain/scales'

import { TrendChart } from './TrendChart'

import { SegmentedControl } from '@/shared/components/SegmentedControl'

const ID_PREFIX = 'trend'

/**
 * Trend of the scales that have at least two measurements. With both
 * available a segmented control switches between them.
 *
 * @param {object} props
 * @param {Record<string, object[]>} props.histories - newest first, keyed by scale
 * @param {string[]} props.scaleKeys - scales with at least two measurements
 */
export function TrendSection({ histories, scaleKeys }) {
  const [selected, setSelected] = useState(scaleKeys[0])
  const current = scaleKeys.includes(selected) ? selected : scaleKeys[0]
  const scale = SCALES[current]

  const points = histories[current].slice(0, MAX_TREND_POINTS).reverse()
  const change = describeChange(
    Number(points[points.length - 1].score) - Number(points[0].score),
    'lần đo đầu tiên',
  )
  const multiple = scaleKeys.length > 1

  return (
    <div className="cbt-surface p-5 sm:p-6">
      {multiple ? (
        <SegmentedControl
          options={scaleKeys.map((key) => ({
            id: key,
            label: `${SCALES[key].label} · ${SCALES[key].name}`,
          }))}
          value={current}
          onChange={setSelected}
          ariaLabel="Chọn thang đo"
          idPrefix={ID_PREFIX}
          className="max-w-md"
        />
      ) : null}

      <div
        role={multiple ? 'tabpanel' : undefined}
        id={multiple ? `${ID_PREFIX}-panel-${current}` : undefined}
        aria-labelledby={multiple ? `${ID_PREFIX}-tab-${current}` : undefined}
        className={multiple ? 'mt-6' : undefined}
      >
        <p className="text-sm font-semibold text-slate-500">
          {scale.label} · {scale.name}
        </p>
        <p className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-slate-900">
          {change.text}
        </p>
        <p className="mt-1 text-sm text-slate-500">Qua {points.length} lần đo</p>
        <div className="mt-5">
          <TrendChart key={current} scale={scale} points={points} />
        </div>
      </div>
    </div>
  )
}
