import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Segmented control (iOS `UISegmentedControl`) built on the shadcn `Button`.
 *
 * - Track: a quiet grey capsule; the selected segment is a white raised pill,
 *   so the choice reads as "one of these", not as page navigation.
 * - Scrolls horizontally when the segments overflow (hidden scrollbar).
 * - Segment: min 36px tall, press feedback comes from `Button` (scale 0.97).
 * - Selected state is exposed as `aria-pressed` (these filter a list in
 *   place; they do not swap tab panels).
 * - Inactive text is slate-600 (7:1 on the track; slate-400 fails AA).
 * - Counter sits outside the track, right-aligned, tabular figures.
 */
export function EditorialTabBar({ tabs = [], active, onChange, counter, className }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <nav
        className="flex min-w-0 max-w-full flex-nowrap items-center gap-5 overflow-x-auto border-b border-slate-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Bộ lọc"
      >
        {tabs.map((t) => {
          const selected = active === t.id
          return (
            <Button
              key={t.id}
              variant="ghost"
              size="sm"
              aria-pressed={selected}
              onClick={() => onChange?.(t.id)}
              className={cn(
                'h-12 shrink-0 rounded-none border-b-3 px-1 text-sm active:scale-100',
                selected
                  ? 'border-brand-700 bg-transparent font-semibold text-brand-700 hover:bg-brand-50'
                  : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-brand-700',
              )}
            >
              {t.label}
            </Button>
          )
        })}
      </nav>
      {counter && (
        <div className="ml-auto shrink-0 text-xs text-slate-500 tabular-nums" aria-hidden="true">
          {counter.count}
          {counter.suffix && ` ${counter.suffix}`}
        </div>
      )}
    </div>
  )
}
