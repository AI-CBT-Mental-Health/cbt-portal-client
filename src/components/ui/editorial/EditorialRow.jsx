import { cn } from '@/lib/utils'

import { useIsInEditorialList } from './EditorialListContext'

/**
 * @file EditorialRow — atom row cho editorial list.
 *
 * Dùng bên trong `<EditorialRowList>` (hoặc đứng riêng). Row editorial chỉ là
 * một dải ngang với border-b + padding vừa đủ (py-4/5/6 tuỳ size).
 *
 * Khác với `<Card interactive>` ở chỗ: KHÔNG box, KHÔNG shadow, KHÔNG hover-lift.
 * Chỉ `hover:border-brand-400` khi interactive=true để feedback ngầm.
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
  const padding =
    size === 'sm' ? 'py-3' : size === 'lg' ? 'py-6' : 'py-5'

  const border = divider === 'none' ? '' : 'border-b border-slate-200'

  /**
   * Đang nằm trong `EditorialRowList` → mặc định render `<li>` để `<ol>` có
   * đúng cấu trúc danh sách. `as` tường minh (do caller truyền) vẫn ưu tiên.
   */
  const inList = useIsInEditorialList()
  const Tag = as ?? (inList ? 'li' : 'div')

  return (
    <Tag
      className={cn(
        border,
        padding,
        interactive &&
          'group transition hover:border-brand-400',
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
