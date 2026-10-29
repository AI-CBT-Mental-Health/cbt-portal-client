import { cn } from '@/lib/utils'

/**
 * Tab bar dạng gạch chân, cuộn ngang khi tràn.
 *
 * - Nav: cuộn ngang, ẩn scrollbar
 * - Tab: cao tối thiểu 44px (touch target), phản hồi ngay khi nhấn (scale)
 * - Active: gạch chân bg-slate-900 + chữ slate-900 + aria-pressed
 * - Inactive: slate-500 (4.8:1 trên nền trắng; slate-400 chỉ đạt 2.6:1)
 * - Counter: flex-shrink-0 ở cuối nav, không absolute để không đè tab
 */
export function EditorialTabBar({ tabs = [], active, onChange, counter, className }) {
  return (
    <div className={cn('border-b border-slate-200', className)}>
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
              aria-pressed={selected}
              onClick={() => onChange?.(t.id)}
              className={cn(
                'group relative min-h-11 whitespace-nowrap py-2.5 text-left text-sm font-medium transition-[color,transform] duration-150 active:scale-[0.97]',
                'px-3 first:pl-1',
                selected ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800',
              )}
            >
              {t.label}
              {selected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-[-1px] h-[2px] rounded-full bg-slate-900 first:inset-x-1"
                />
              )}
            </button>
          )
        })}
        {counter && (
          <div
            className="ml-auto flex shrink-0 items-center self-stretch py-3 pr-1 pl-3 text-xs text-slate-500 tabular-nums"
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
