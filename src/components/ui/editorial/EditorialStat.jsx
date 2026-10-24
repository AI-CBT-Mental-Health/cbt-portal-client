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
      {/*
        Bug: value dài (vd "deletion_requested") + suffix ("18 lần") tràn ngang
        chồng chữ vì parent chỉ rộng 200px.

        Cách sửa: KHÔNG dùng `inline-flex` — nó shrink-to-fit nên không bị
        ràng buộc bởi width của parent, vẫn tràn. Thay bằng block thường có
        `flex flex-wrap` (co đúng 100% width cha) + `justify-center`:
          - `flex-wrap` + `gap-x-1` → suffix xuống dòng khi không đủ chỗ
          - `justify-center` → vẫn canh giữa như `text-center` cũ
          - `min-w-0` cho phép co lại trong grid hẹp
        Value và suffix tách thành 2 span riêng, mỗi span `min-w-0 break-words`
        để chuỗi dài không đẩy khối ra ngoài.
      */}
      <div
        className={cn('flex flex-wrap items-baseline justify-center gap-x-1', valueClass)}
        style={{ fontFamily: 'var(--font-serif)', ...(styleColor ?? {}) }}
      >
        <span className="min-w-0 break-words text-[42px] font-medium leading-none tabular-nums">
          {hasValue ? value : '—'}
        </span>
        {suffix && hasValue && (
          <span className="min-w-0 break-words text-base leading-none text-slate-400">
            {suffix}
          </span>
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
