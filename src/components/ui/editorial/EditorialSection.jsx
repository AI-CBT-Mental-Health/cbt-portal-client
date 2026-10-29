import { cn } from '@/lib/utils'

/**
 * @file EditorialSection — tiêu đề nhóm + thân section.
 *
 * Apple tách các nhóm bằng khoảng trắng và tiêu đề, không bằng đường kẻ ngang
 * toàn chiều rộng. Thân section thường là một nhóm (`EditorialRowList`) hoặc
 * lưới tile (`EditorialStat`) tự mang bề mặt riêng.
 *
 * - h2 20-24px, weight 600 (tracking âm lấy từ rule `h2` ở base layer)
 * - eyebrow (tuỳ chọn): nhãn nhỏ màu thương hiệu phía trên tiêu đề. Dùng nhãn
 *   có nghĩa ("Tuần này"), không dùng số thứ tự ("Hai.") vì không giúp người
 *   dùng định hướng.
 * - description (tuỳ chọn) và meta (slot bên phải: bộ đếm, link phụ)
 * - `divider` (mặc định false): bật đường kẻ dưới section khi thật sự cần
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
  divider = false,
  children,
  ...props
}) {
  return (
    <section
      className={cn('ed-rise', divider && 'border-b border-slate-200 pb-10', className)}
      style={animationDelay != null ? { animationDelay: `${animationDelay}ms` } : undefined}
      {...props}
    >
      <header className="mb-4 flex items-end justify-between gap-4 px-1">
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
