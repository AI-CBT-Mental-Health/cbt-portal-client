import { severityColor } from '@/core/format'
import { cn } from '@/lib/utils'

/**
 * @file EditorialStat — tile số liệu (giống `MoodTile` của client dashboard).
 *
 * - Bề mặt `cbt-surface` (trắng, hairline) trên nền xám — mỗi con số là một
 *   tile riêng, đọc được ngay cả khi lưới xuống 2 cột trên mobile.
 * - Nhãn ở trên (12px semibold slate-500), số ở dưới: 36-40px semibold,
 *   tabular-nums, tracking âm (cỡ lớn → chữ phải sát lại).
 * - Tô màu theo mức độ nghiêm trọng qua `severity` (core/format.severityColor).
 * - `icon` (tuỳ chọn): glyph trần một màu cạnh nhãn, không chip màu.
 * - `hint` (tuỳ chọn): một dòng giải thích dưới số.
 * - `plain`: bỏ bề mặt khi tile đã nằm trong một surface khác.
 *
 * Value dài + suffix có thể tràn cột hẹp → `flex-wrap` + `break-words`.
 *
 * @example
 *   <EditorialStat value={7} caption="Khách hàng" icon={Users} />
 *   <EditorialStat value={18} caption="PHQ-9" suffix="/ 27" severity="severe" />
 */
export function EditorialStat({
  value,
  caption,
  suffix,
  severity,
  icon: Icon,
  hint,
  plain = false,
  className,
}) {
  const hasValue = value !== null && value !== undefined
  const styleColor = severity && hasValue ? { color: severityColor(severity) } : undefined
  const valueClass = hasValue ? 'text-slate-900' : 'text-slate-300'

  return (
    <div className={cn('flex min-w-0 flex-col gap-3', !plain && 'cbt-surface p-5', className)}>
      {caption && (
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          {Icon && <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />}
          <span className="truncate">{caption}</span>
        </div>
      )}
      <div
        className={cn('flex flex-wrap items-baseline gap-x-1', valueClass)}
        style={styleColor}
      >
        <span className="min-w-0 break-words text-4xl font-semibold leading-none tracking-[-0.03em] tabular-nums">
          {hasValue ? value : '—'}
        </span>
        {suffix && hasValue && (
          <span className="min-w-0 break-words text-base font-medium leading-none tracking-normal text-slate-400">
            {suffix}
          </span>
        )}
      </div>
      {hint && <p className="text-xs leading-relaxed text-slate-500">{hint}</p>}
    </div>
  )
}
