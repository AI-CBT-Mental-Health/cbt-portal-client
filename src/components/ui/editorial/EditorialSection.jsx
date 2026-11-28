import { cn } from '@/lib/utils'

/**
 * @file EditorialSection — tiêu đề nhóm + thân section.
 *
 * Apple tách các nhóm bằng khoảng trắng và tiêu đề, không bằng đường kẻ ngang
 * toàn chiều rộng. Thân section thường là một nhóm (`EditorialRowList`) hoặc
 * lưới tile (`EditorialStat`) tự mang bề mặt riêng.
 *
 * - h2 20-24px, weight 600, tracking -0.01em
 * - eyebrow (tuỳ chọn): nhãn nhỏ màu thương hiệu phía trên tiêu đề. Dùng nhãn
 *   có nghĩa ("Tuần này"), không dùng số thứ tự ("Hai.").
 * - description (tuỳ chọn) và meta (slot bên phải: bộ đếm, nút phụ)
 * - `divider` (mặc định false): bật đường kẻ dưới section khi thật sự cần
 *
 * @example
 *   <EditorialSection title="Theo dõi" meta={<Button variant="tinted" size="sm">Xem</Button>}>
 *     <EditorialRowList>…</EditorialRowList>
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
      <header className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          {eyebrow && <div className="mb-0.5 text-sm font-semibold text-brand-700">{eyebrow}</div>}
          <h2 className="text-balance text-xl font-semibold leading-tight tracking-[-0.01em] text-slate-900 sm:text-2xl">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
          )}
        </div>
        {meta && (
          <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
            {meta}
          </div>
        )}
      </header>

      {children && <div>{children}</div>}
    </section>
  )
}
