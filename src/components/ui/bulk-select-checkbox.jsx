import { Checkbox } from '@/components/ui/checkbox'

/**
 * @file BulkSelectCheckbox — ô chọn một mục trong danh sách admin.
 *
 * Wrapper mỏng quanh `Checkbox` của design system để 9 trang admin dùng
 * chung một markup + một nhãn a11y thống nhất.
 *
 * Đặt checkbox là **sibling** của nội dung hàng (không bọc ngoài) để không
 * phá cấu trúc `<li>` của `EditorialRowList` / `SortableList`, và không bị
 * kích hoạt khi bấm vào phần nội dung.
 *
 * @example
 *   <BulkSelectCheckbox
 *     checked={isSelected(item.id)}
 *     onCheckedChange={() => toggle(item.id)}
 *     label={`Chọn ${item.title}`}
 *   />
 */
export function BulkSelectCheckbox({ checked, onCheckedChange, label, disabled }) {
  return (
    <span className="flex shrink-0 items-center">
      <Checkbox
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-label={label}
        disabled={disabled}
      />
    </span>
  )
}
