import { useIsInEditorialList } from './EditorialListContext'

import { cn } from '@/lib/utils'

/**
 * @file EditorialRow — một hàng trong nhóm (inset grouped list).
 *
 * Dùng bên trong `<EditorialRowList>` (hoặc đứng riêng). Hàng nằm trong list
 * được đệm ngang `px-4/5` vì bề mặt trắng bo góc của list đã là khung; vạch
 * phân cách giữa các hàng là hairline và hàng cuối không có vạch.
 *
 * `interactive`: highlight nền ngay khi trỏ/nhấn (không chờ nhả chuột) — đúng
 * hành vi của list iOS.
 *
 * `as` — tag HTML. Mặc định `'div'` (row đứng riêng). Khi nằm trong
 * `EditorialRowList` thì component cha tự truyền `as='li'` để `<ol>` có đúng
 * cấu trúc danh sách (`<ol><li>…</li></ol>`) — HTML không cho phép `<ol>`
 * chứa thẻ `<div>` trực tiếp.
 *
 * @example
 *   <EditorialRow interactive size="md">
 *     <div>Tên khách hàng</div>
 *     <div>Right meta</div>
 *   </EditorialRow>
 */
export function EditorialRow({
  size = 'md',
  interactive = false,
  divider = 'auto', // 'auto' | 'none'
  animationDelay,
  as,
  children,
  className,
  ...props
}) {
  // iOS list cell: ~56px tall for a two-line row (md), 44px for one line (sm).
  const padding = size === 'sm' ? 'py-2.5' : size === 'lg' ? 'py-5' : 'py-3.5'

  /**
   * Đang nằm trong `EditorialRowList` → mặc định render `<li>` để `<ol>` có
   * đúng cấu trúc danh sách. `as` tường minh (do caller truyền) vẫn ưu tiên.
   */
  const inList = useIsInEditorialList()
  const Tag = as ?? (inList ? 'li' : 'div')

  // Trong list, `divide-y` của EditorialRowList đã vẽ vạch giữa các hàng —
  // thêm border-b ở đây sẽ ra vạch đôi.
  const border = divider === 'none' || inList ? '' : 'border-b border-slate-900/[0.06]'

  return (
    <Tag
      className={cn(
        border,
        padding,
        inList && 'px-4 sm:px-5',
        interactive &&
          'group cursor-pointer transition-colors duration-150 hover:bg-slate-900/[0.035] active:bg-slate-900/[0.06]',
        className,
      )}
      style={
        animationDelay != null ? { animationDelay: `${animationDelay}ms` } : undefined
      }
      {...props}
    >
      {children}
    </Tag>
  )
}
