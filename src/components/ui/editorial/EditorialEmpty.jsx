import { cn } from '@/lib/utils'

/**
 * @file EditorialEmpty — trạng thái trống: một câu rõ ràng + (tuỳ chọn) bước kế tiếp.
 *
 * Mặc định là một bề mặt `cbt-surface` để đứng đúng chỗ của danh sách sẽ xuất
 * hiện (không làm layout nhảy khi dữ liệu về). `plain` bỏ bề mặt khi đã nằm
 * trong một surface khác.
 *
 * - `eyebrow` (tuỳ chọn): dòng tiêu đề ngắn 15px semibold ("Chưa có buổi hẹn").
 * - `icon` (tuỳ chọn): glyph trần màu slate-400 phía trên (trang trí, aria-hidden).
 * - Chữ mô tả slate-500 (4.8:1). Luôn nên truyền `cta` khi có bước kế tiếp.
 *
 * @example
 *   <EditorialEmpty
 *     eyebrow="Chưa có yêu cầu"
 *     message="Yêu cầu kết nối mới sẽ xuất hiện ở đây."
 *     cta={<Button asChild variant="tinted" size="sm"><Link to="/x">Mở</Link></Button>}
 *   />
 */
export function EditorialEmpty({ message, eyebrow, icon: Icon, cta, plain = false, className }) {
  return (
    <div className={cn('px-6 py-10 text-center', !plain && 'cbt-surface', className)}>
      {Icon && (
        <Icon className="mx-auto mb-3 h-6 w-6 text-slate-300" strokeWidth={1.75} aria-hidden="true" />
      )}
      {eyebrow && <div className="mb-1 text-[15px] font-semibold text-slate-900">{eyebrow}</div>}
      <p className="mx-auto max-w-sm text-sm leading-relaxed text-slate-500">{message}</p>
      {cta && <div className="mt-4 flex justify-center">{cta}</div>}
    </div>
  )
}
