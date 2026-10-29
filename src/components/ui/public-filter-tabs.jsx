import { cn } from '@/lib/utils'

export function PublicFilterTabs({ tabs = [], active, onChange, count, className }) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <div
        className="inline-flex max-w-full flex-wrap gap-1 rounded-2xl bg-slate-100 p-1"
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
                'min-h-10 rounded-xl px-3.5 text-sm font-medium transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.97]',
                selected
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5'
                  : 'text-slate-600 hover:bg-white/70 hover:text-slate-900',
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
