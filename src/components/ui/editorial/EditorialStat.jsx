import { severityColor } from '@/core/format'
import { cn } from '@/lib/utils'

/**
 * @file EditorialStat — một con số + nhãn, không khung.
 *
 * - Số: 36px, weight 600, tabular-nums, tracking âm (cỡ lớn → chữ phải sát lại)
 * - Tô màu theo mức độ nghiêm trọng qua `severity` (core/format.severityColor)
 * - Nhãn: 12px weight 500, slate-500 (4.8:1 trên nền trắng)
 * - Suffix ("/ 27") mờ hơn số
 *
 * Value dài (vd "deletion_requested") + suffix có thể tràn trong cột hẹp, nên
 * dùng `flex flex-wrap` (co đúng 100% cha) thay vì `inline-flex`, và mỗi span
 * có `min-w-0 break-words`.
 *
 * @example
 *   <EditorialStat value={7} caption="Khách hàng" />
 *   <EditorialStat value={20} caption="Buổi hẹn" suffix="/ 27" />
 *   <EditorialStat value={18} caption="PHQ-9" severity="severe" />
 */
export function EditorialStat({ value, caption, suffix, severity, className }) {
  const hasValue = value !== null && value !== undefined
  const styleColor = severity ? { color: severityColor(severity) } : undefined
  const valueClass = hasValue ? 'text-slate-900' : 'text-slate-300'

  return (
    <div className={cn('text-center', className)}>
      <div
        className={cn('flex flex-wrap items-baseline justify-center gap-x-1', valueClass)}
        style={styleColor}
      >
        <span className="min-w-0 break-words text-4xl font-semibold leading-none tracking-[-0.03em] tabular-nums">
          {hasValue ? value : '—'}
        </span>
        {suffix && hasValue && (
          <span className="min-w-0 break-words text-base leading-none text-slate-400">{suffix}</span>
        )}
      </div>
      {caption && <div className="mt-2 text-xs font-medium text-slate-500">{caption}</div>}
    </div>
  )
}
