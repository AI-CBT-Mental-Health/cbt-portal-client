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
        className="flex min-w-0 max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto rounded-full bg-slate-900/[0.05] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                'h-8 shrink-0 rounded-full px-3.5 text-[13px]',
                selected
                  ? 'bg-white font-semibold text-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.1),0_0_0_0.5px_rgba(0,0,0,0.04)] hover:bg-white'
                  : 'text-slate-600 hover:bg-slate-900/[0.04] hover:text-slate-900',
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
