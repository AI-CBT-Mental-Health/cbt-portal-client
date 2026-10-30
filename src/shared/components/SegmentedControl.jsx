import { useRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * Segmented control (iOS `UISegmentedControl`) implemented as an ARIA tablist.
 * The white thumb slides between segments with a CSS transition, so a second
 * tap mid-slide simply retargets from wherever the thumb currently is.
 * Arrow keys / Home / End move selection (roving tabindex).
 *
 * @param {object} props
 * @param {{ id: string, label: string, count?: number }[]} props.options
 * @param {string} props.value - id of the selected option
 * @param {(id: string) => void} props.onChange
 * @param {string} props.ariaLabel
 * @param {string} props.idPrefix - used to link each tab to its panel:
 *   tab id = `${idPrefix}-tab-${id}`, panel id should be `${idPrefix}-panel-${id}`
 * @param {string} [props.className]
 */
export function SegmentedControl({ options, value, onChange, ariaLabel, idPrefix, className }) {
  const refs = useRef({})
  const count = options.length
  const index = Math.max(
    0,
    options.findIndex((o) => o.id === value),
  )

  const move = (nextIndex) => {
    const next = options[(nextIndex + count) % count]
    onChange(next.id)
    refs.current[next.id]?.focus()
  }

  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      move(index + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      move(index - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      move(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      move(count - 1)
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('relative grid rounded-xl bg-slate-900/[0.06] p-1', className)}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-lg bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12),0_0_0_0.5px_rgba(0,0,0,0.04)] transition-transform duration-300 ease-[var(--ease-soft)]"
        style={{
          width: `calc((100% - 0.5rem) / ${count})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((option) => {
        const selected = option.id === value
        return (
          <button
            key={option.id}
            ref={(node) => {
              refs.current[option.id] = node
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${option.id}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${option.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.id)}
            onKeyDown={onKeyDown}
            className={cn(
              'relative z-10 flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-[color,transform] duration-100 active:scale-[0.97]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600',
              selected ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900',
            )}
          >
            {option.label}
            {typeof option.count === 'number' ? (
              <span className="text-xs font-medium tabular-nums text-slate-500">
                {option.count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
