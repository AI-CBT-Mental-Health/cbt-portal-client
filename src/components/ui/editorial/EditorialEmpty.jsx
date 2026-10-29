import { cn } from '@/lib/utils'

/**
 * @file EditorialEmpty — trạng thái trống: một câu rõ ràng + (tuỳ chọn) bước kế tiếp.
 *
 * Chữ dùng slate-500 (4.8:1). slate-400 chỉ đạt 2.6:1 nên không dùng cho nội
 * dung cần đọc. Luôn nên truyền `cta` khi người dùng có thể làm gì đó tiếp.
 *
 * @example
 *   <EditorialEmpty
 *     message="Chưa có yêu cầu kết nối nào."
 *     cta={<Link to="/x">Tìm tham vấn viên</Link>}
 *   />
 */
export function EditorialEmpty({ message, eyebrow, cta, className }) {
  return (
    <div className={cn('py-10 text-center', className)}>
      {eyebrow && <div className="mb-1 text-xs font-semibold text-slate-500">{eyebrow}</div>}
      <p className="text-sm leading-relaxed text-slate-500">{message}</p>
      {cta && <div className="mt-4">{cta}</div>}
    </div>
  )
}
