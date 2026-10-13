import { cn } from '@/lib/utils'

/**
 * @file EditorialTabBar — underline tab strip theo editorial pattern.
 *
 * Thay thế cho `<Card><CardContent className="flex flex-wrap gap-2 p-3">`.
 * Editorial: border-b border-slate-200 ở dưới; tab active có
 * border-b-2 + text-slate-900; tab inactive text-slate-400 hover slate-700.
 *
 * Hỗ trợ counter slot (`counter={{count, suffix}}`) render tabular-nums
 * bên phải cùng hàng tab — dùng cho "06 / 09" style.
 *
 * @example
 *   <EditorialTabBar
 *     tabs={[{id:'mine',label:'Của tôi'}, {id:'queue',label:'Bệnh nhân chờ'}]}
 *     active={active}
 *     onChange={setActive}
 *     counter={{count: 6, suffix: '/ 9'}}
 *   />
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
        'flex items-baseline gap-6 border-b border-slate-200',
        className,
      )}
    >
      {tabs.map((t) => {
        const selected = active === t.id
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange?.(t.id)}
            className={cn(
              'group relative -mb-px pb-2 text-left text-[15px] font-medium transition',
              selected
                ? 'border-b-2 border-slate-900 text-slate-900'
                : 'border-b-2 border-transparent text-slate-400 hover:text-slate-700',
            )}
          >
            {t.label}
            {selected && (
              <span
                aria-hidden="true"
                className="absolute -bottom-px left-0 h-px w-full bg-slate-900"
              />
            )}
          </button>
        )
      })}
      {counter && (
        <div className="ml-auto pb-2 text-[11px] uppercase tracking-[0.16em] text-slate-400 tabular-nums">
          {counter.count}
          {counter.suffix && ` ${counter.suffix}`}
        </div>
      )}
    </div>
  )
}
