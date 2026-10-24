import { EditorialRowList } from './EditorialRowList'

import { cn } from '@/lib/utils'


/**
 * @file EditorialScrollList — khung cuộn cố định cho danh sách dài.
 *
 * ## Vì sao cần
 *
 * Trước đây các danh sách dài (tham vấn viên, yêu cầu kết nối, hộp duyệt…)
 * render thẳng vào flow của trang. Mỗi item là 1 dải ngang ~180px nên:
 *  - `section` chứa list phình to theo số item → chiều cao component tăng vô
 *    hạn, kéo dài cả trang.
 *  - Người dùng phải cuộn cả trang chỉ để xem hết danh sách.
 *
 * Component này bọc `EditorialRowList` trong một khung có **chiều cao tối đa
 * cố định** (`maxHeight`) + `overflow-y-auto` → chiều cao của `section` không
 * còn phình theo số item, và danh sách tự cuộn bên trong 1 khung.
 *
 * ## Ngữ nghĩa ListView
 *
 * `EditorialRowList` render `<ol role="list">` với mỗi row là `<li>` → đúng
 * cấu trúc danh sách trên web (các phần tử riêng lẻ hiển thị nối tiếp nhau
 * theo chiều dọc trong 1 danh sách).
 *
 * Khung cuộn được đánh dấu `role="region"` + `tabIndex={0}` để người dùng
 * bàn phím (và screen reader) có thể cuộn vào trong vùng này — không chỉ
 * cuộn được bằng chuột.
 *
 * @example
 *   <EditorialScrollList label="Danh sách tham vấn viên">
 *     {items.map((c) => <EditorialRow key={c.id}>…</EditorialRow>)}
 *   </EditorialScrollList>
 */
export function EditorialScrollList({
  label,
  maxHeight = '70vh',
  stagger,
  increment = 60,
  children,
  className,
  listClassName,
  ...props
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn(
        'overflow-y-auto overscroll-contain',
        // Viền hairline + nền nhẹ để người dùng thấy rõ đây là 1 khung cuộn.
        'border border-slate-200/80 bg-slate-50/40',
        className,
      )}
      style={{ maxHeight }}
      {...props}
    >
      <EditorialRowList
        stagger={stagger}
        increment={increment}
        className={listClassName}
      >
        {children}
      </EditorialRowList>
    </div>
  )
}
