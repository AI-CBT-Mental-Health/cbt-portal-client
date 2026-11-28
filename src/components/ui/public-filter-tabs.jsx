import { cn } from '@/lib/utils'

export function PublicFilterTabs({ tabs = [], active, onChange, count, className }) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <div
        className="inline-flex max-w-full gap-6 overflow-x-auto border-b border-slate-200"
        role="tablist"
        aria-label="Bộ lọc"
      >
        {tabs.map((tab) => {
          const selected = active === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onChange?.(tab.id)}
              className={cn(
                'min-h-12 shrink-0 border-b-3 px-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-600',
                selected
                  ? 'border-brand-700 font-semibold text-brand-700'
                  : 'border-transparent text-slate-600 hover:text-brand-700',
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      {count != null && (
        <span className="text-sm tabular-nums text-slate-500" aria-live="polite">
          {count}
        </span>
      )}
    </div>
  )
}
