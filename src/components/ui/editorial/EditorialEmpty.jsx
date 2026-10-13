import { cn } from '@/lib/utils'

/**
 * @file EditorialEmpty — empty state theo editorial pattern.
 *
 * Thay thế cho `<Card><CardContent className="p-10 text-center">`.
 * Editorial để trống: chỉ một đoạn text-slate-400 vừa đủ, eyebrow + CTA tùy
 * chọn. Không có icon, không có khung.
 *
 * @example
 *   <EditorialEmpty
 *     eyebrow="Mới."
 *     message="Chưa có yêu cầu kết nối nào."
 *     cta={<Link to="/x">Tìm hiểu thêm</Link>}
 *   />
 */
export function EditorialEmpty({
  message,
  eyebrow,
  cta,
  className,
}) {
  return (
    <div className={cn('py-10 text-center', className)}>
      {eyebrow && (
        <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
          {eyebrow}
        </div>
      )}
      <p className="text-[15px] leading-relaxed text-slate-400">{message}</p>
      {cta && <div className="mt-4">{cta}</div>}
    </div>
  )
}
