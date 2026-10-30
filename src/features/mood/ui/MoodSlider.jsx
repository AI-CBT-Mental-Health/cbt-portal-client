import { useRef, useState } from 'react'

import { MOODS } from '../domain/moods'

const STEPS = MOODS.length
const RAIL_GRADIENT = `linear-gradient(90deg, ${MOODS.map((m) => m.deep).join(', ')})`

/** Vị trí con trỏ trên thanh → mức 1..5 gần nhất. */
function valueFromPointer(clientX, rect) {
  if (!rect.width) return null
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
  return Math.round(ratio * (STEPS - 1)) + 1
}

/**
 * Thanh trượt 5 mức. Phản hồi ngay khi chạm (pointer-down), bám theo con trỏ
 * 1:1 khi kéo (pointer capture) và dán vào mức gần nhất. Chưa chọn thì không có
 * núm — chạm vào đâu núm xuất hiện đúng chỗ đó.
 *
 * @param {{ value: number | null, onChange: (value: number) => void }} props
 */
export function MoodSlider({ value, onChange }) {
  const railRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const commit = (clientX) => {
    const next = valueFromPointer(clientX, railRef.current.getBoundingClientRect())
    if (next !== null && next !== value) onChange(next)
  }

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDragging(true)
    commit(e.clientX)
  }

  const onPointerMove = (e) => {
    if (dragging) commit(e.clientX)
  }

  const endDrag = (e) => {
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    setDragging(false)
  }

  const onKeyDown = (e) => {
    const base = value ?? Math.ceil(STEPS / 2)
    const next = {
      ArrowRight: value === null ? base : base + 1,
      ArrowUp: value === null ? base : base + 1,
      ArrowLeft: value === null ? base : base - 1,
      ArrowDown: value === null ? base : base - 1,
      Home: 1,
      End: STEPS,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    onChange(Math.min(STEPS, Math.max(1, next)))
  }

  const mood = value === null ? null : MOODS[value - 1]
  const percent = value === null ? 0 : ((value - 1) / (STEPS - 1)) * 100

  return (
    <div>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Tâm trạng hôm nay"
        aria-orientation="horizontal"
        aria-valuemin={1}
        aria-valuemax={STEPS}
        aria-valuenow={value ?? undefined}
        aria-valuetext={mood ? mood.label : 'Chưa chọn'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        className="group relative flex h-14 cursor-pointer touch-none select-none items-center px-4 focus-visible:outline-none"
      >
        <div ref={railRef} className="relative h-3 w-full">
          <div
            className="absolute inset-0 rounded-full opacity-90"
            style={{ backgroundImage: RAIL_GRADIENT }}
          />
          {MOODS.map((m, i) => (
            <span
              key={m.value}
              aria-hidden="true"
              className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70"
              style={{ left: `${(i / (STEPS - 1)) * 100}%` }}
            />
          ))}
          {mood && (
            <span
              aria-hidden="true"
              className={`absolute top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_2px_10px_rgba(15,23,42,0.28)] ring-1 ring-slate-900/10 group-focus-visible:ring-2 group-focus-visible:ring-brand-600 ${
                dragging
                  ? 'scale-110'
                  : 'transition-[left,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
              }`}
              style={{ left: `${percent}%` }}
            />
          )}
        </div>
      </div>
      <div
        className="flex justify-between px-4 text-xs font-medium text-slate-500"
        aria-hidden="true"
      >
        <span>{MOODS[0].label}</span>
        <span>{MOODS[STEPS - 1].label}</span>
      </div>
    </div>
  )
}
