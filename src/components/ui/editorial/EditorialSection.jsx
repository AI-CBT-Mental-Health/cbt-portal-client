import { cn } from '@/lib/utils'

/**
 * @file EditorialSection — section heading ruler-line pattern.
 *
 * Pattern theo /client editorial (ClientDashboardPage "Theo dõi", "Phiên sắp tới"):
 *   - `ed-rise` entrance (animationDelay là tùy chọn)
 *   - border-b border-slate-200 = ruler line dưới header (tắt qua
 *     `divider={false}` cho section cuối trang — tránh kẻ ngang thừa
 *     nằm dưới layout)
 *   - eyebrow (optional) uppercase tracking-[0.2em]
 *   - serif h2 28px tracking-[-0.015em]
 *   - description (optional)
 *   - meta slot bên phải (vd: tab counter, link phụ)
 *   - children render bên dưới header
 *
 * Triết lý: KHÔNG dùng <Card> bao section nữa. Editorial chỉ vẽ 1 đường kẻ
 * chia đôi, phần thân để trắng — breathing space làm content tự nổi bật.
 *
 * @example
 *   <EditorialSection
 *     eyebrow="Hai."
 *     title="Theo dõi"
 *     description="Cảm xúc 7 ngày gần nhất."
 *     animationDelay={120}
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
      style={
        animationDelay != null ? { animationDelay: `${animationDelay}ms` } : undefined
      }
      {...props}
    >
      <header className="mb-6 flex items-baseline justify-between gap-4">
        <div>
          {eyebrow && (
            <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              <span className="text-slate-900">{eyebrow.split('.')[0]}.</span>
              {eyebrow.split('.').slice(1).join('.') || null}
            </div>
          )}
          <h2
            className="text-[28px] font-medium leading-[1.1] tracking-[-0.015em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {title}
          </h2>
          {description && (
            <p className="mt-2 text-[14px] leading-relaxed text-slate-600">
              {description}
            </p>
          )}
        </div>
        {meta && (
          <div className="shrink-0 text-[11px] uppercase tracking-[0.16em] text-slate-400 tabular-nums">
            {meta}
          </div>
        )}
      </header>

      {children && <div>{children}</div>}
    </section>
  )
}
