import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

/**
 * Inset grouped list of choices (the iOS Settings pattern). Each row is a
 * toggle button: single-choice lists pass an `isSelected` that matches one
 * value, multi-choice lists match several.
 *
 * @param {object} props
 * @param {Array<{ value: string|number, label: string, desc?: string }>} props.options
 * @param {(option: object) => boolean} props.isSelected
 * @param {(option: object) => void} props.onSelect
 * @param {string} [props.testId]
 * @param {string} [props.label] - accessible name of the list
 */
export function OptionList({ options, isSelected, onSelect, testId, label }) {
  return (
    <ul
      role="list"
      aria-label={label}
      data-testid={testId}
      className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden"
    >
      {options.map((opt) => {
        const selected = isSelected(opt)
        return (
          <li key={String(opt.value)} role="listitem">
            <Button
              variant="ghost"
              aria-pressed={selected}
              onClick={() => onSelect(opt)}
              className={cn(
                'h-auto min-h-14 w-full justify-start gap-3 px-5 py-3 text-left font-normal hover:bg-transparent active:bg-slate-100',
                selected && 'bg-brand-50/70 hover:bg-brand-50/70',
              )}
            >
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    'block text-[17px] leading-snug',
                    selected ? 'font-semibold text-slate-900' : 'text-slate-900',
                  )}
                >
                  {opt.label}
                </span>
                {opt.desc ? (
                  <span className="mt-0.5 block text-sm leading-snug text-slate-600">
                    {opt.desc}
                  </span>
                ) : null}
              </span>
              <Check
                className={cn(
                  'h-5 w-5 shrink-0 text-brand-600 transition-opacity duration-100',
                  selected ? 'opacity-100' : 'opacity-0',
                )}
                strokeWidth={2.5}
                aria-hidden="true"
              />
            </Button>
          </li>
        )
      })}
    </ul>
  )
}
