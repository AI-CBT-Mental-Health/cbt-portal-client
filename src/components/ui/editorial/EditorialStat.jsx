import { severityColor } from '@/core/format'
import { cn } from '@/lib/utils'

/**
 * @file EditorialStat — stat figure theo editorial pattern.
 *
 * - Serif 42px leading-none tabular-nums (var(--font-serif))
 * - Có thể tô màu theo severity level (dùng severityColor()
 *   từ core/format.js — none/mild/moderate/moderately_severe/severe)
 * - Caption uppercase tracking-[0.16em] text-slate-500
 * - Suffix ("/ 27") hiển thị với tông slate-400 để mờ hơn value
 *
 * Khác EditorialStatRow ở chỗ: card-free, không border, không bg. Chỉ là
 * text figure + caption. Đặt cạnh nhau tạo thành grid figure.
 *
 * @example
 *   <EditorialStat value={7} caption="Khách hàng" />
 *   <EditorialStat value={20} caption="Buổi hẹn" suffix="/ 27" />
 *   <EditorialStat value={18} caption="PHQ-9" severity="severe" />
 */
export function EditorialStat({
  value,
  caption,
  suffix,
  severity,
  className,
}) {
  const hasValue = value !== null && value !== undefined
  const styleColor = severity ? { color: severityColor(severity) } : undefined
  const valueClass = hasValue
    ? 'text-slate-900'
    : 'text-slate-300'

  return (
    <div className={cn('text-center', className)}>
      <div
        className={cn(
          'text-[42px] font-medium leading-none tabular-nums',
          valueClass,
        )}
        style={{ fontFamily: 'var(--font-serif)', ...(styleColor ?? {}) }}
      >
        {hasValue ? value : '—'}
        {suffix && hasValue && (
          <span className="ml-1 text-base text-slate-400">{suffix}</span>
        )}
      </div>
      {caption && (
        <div className="mt-2 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
          {caption}
        </div>
      )}
    </div>
  )
}
