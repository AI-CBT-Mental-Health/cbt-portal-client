import { cn } from '@/lib/utils'

/**
 * @file EditorialSection — heading + thân section, ngăn cách bằng một đường kẻ.
 *
 * - h2 20-24px, weight 600 (tracking âm lấy từ rule `h2` ở base layer)
 * - eyebrow (tuỳ chọn): nhãn nhỏ màu thương hiệu phía trên tiêu đề. Dùng nhãn
 *   có nghĩa ("Tuần này"), không dùng số thứ tự ("Hai.") vì không giúp người
 *   dùng định hướng.
 * - description (tuỳ chọn) và meta (slot bên phải: bộ đếm, link phụ)
 * - `divider={false}` cho section cuối trang để khỏi thừa một đường kẻ
 *
 * @example
 *   <EditorialSection
 *     title="Theo dõi"
 *     description="Cảm xúc 7 ngày gần nhất."
 *     meta={<span>06/09</span>}
 *   >
 *     <Row ... />
 *   </EditorialSection>
 */
export function EditorialSection({
  eyebrow,
  title,
  description,
  meta,
  animationDelay,
  className,
  divider = true,
  children,
  ...props
}) {
  return (
    <section
      className={cn('ed-rise', divider && 'border-b border-slate-200', className)}
      style={animationDelay != null ? { animationDelay: `${animationDelay}ms` } : undefined}
      {...props}
    >
      <header className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <div className="mb-1 text-xs font-semibold text-brand-700">{eyebrow}</div>}
          <h2 className="text-balance text-xl font-semibold leading-tight text-slate-900 sm:text-2xl">
            {title}
          </h2>
          {description && (
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{description}</p>
          )}
        </div>
        {meta && <div className="shrink-0 text-xs text-slate-500 tabular-nums">{meta}</div>}
      </header>

      {children && <div>{children}</div>}
    </section>
  )
}
