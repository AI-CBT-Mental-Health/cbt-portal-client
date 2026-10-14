import { cn } from '@/lib/utils'

/**
 * Underline tab strip với horizontal scroll khi tràn.
 *
 * - Nav: cuộn ngang, scrollbar ẩn
 * - Tab: padding đủ để touch target ≥ 40px
 * - Active: underline bg-slate-900 + text-slate-900
 * - Counter: flex-shrink-0 ở cuối nav, không absolute → không đè tab
 */
export function EditorialTabBar({
  tabs = [],
  active,
  onChange,
  counter,
  className,
}) {
  return (
    <div
      className={cn(
        'border-b border-slate-200',
        className,
      )}
    >
      <nav
        className="-mx-1 flex flex-nowrap items-stretch gap-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Bộ lọc"
      >
        {tabs.map((t) => {
          const selected = active === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange?.(t.id)}
              className={cn(
                'group relative whitespace-nowrap py-3 text-left text-[15px] font-medium transition-colors',
                'px-3 first:pl-1',
                selected
                  ? 'text-slate-900'
                  : 'text-slate-400 hover:text-slate-700',
              )}
            >
              {t.label}
              {selected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-[-1px] h-[2px] bg-slate-900 first:inset-x-1"
                />
              )}
            </button>
          )
        })}
        {counter && (
          <div
            className="ml-auto flex shrink-0 items-center self-stretch py-3 pr-1 pl-3 text-[11px] uppercase tracking-[0.16em] text-slate-400 tabular-nums"
            aria-hidden="true"
          >
            {counter.count}
            {counter.suffix && ` ${counter.suffix}`}
          </div>
        )}
      </nav>
    </div>
  )
}
