import { Children, cloneElement, isValidElement } from 'react'

import { cn } from '@/lib/utils'

const DIVIDE_COLORS = {
  slate: 'divide-slate-200',
  rose: 'divide-rose-200',
}

/**
 * @file EditorialRowList — list ngang theo ruler-line pattern.
 *
 * Thay thế cho `<Card><CardContent>...rows...</CardContent></Card>`. Editorial
 * dùng `<ol className="divide-y divide-slate-200">` với mỗi row là `<li>`.
 *
 * Hỗ trợ stagger entrance (clamp animationDelay về từng row) — caller chỉ
 * cần set `stagger` (delay đầu) + `increment` (ms giữa các row). Component
 * sẽ tự wrap mỗi `<li>` với `style.animationDelay` = stagger + i * increment.
 *
 * @example
 *   <EditorialRowList stagger={120} increment={60}>
 *     <li>Row 1</li>
 *     <li>Row 2</li>
 *   </EditorialRowList>
 */
export function EditorialRowList({
  as = 'ol',
  divideColor = 'slate',
  stagger,
  increment = 60,
  children,
  className,
  ...props
}) {
  const divideClass = DIVIDE_COLORS[divideColor] ?? DIVIDE_COLORS.slate
  const Tag = as

  const rendered = stagger != null
    ? Children.toArray(children).map((child, i) => {
        if (!isValidElement(child)) return child
        const delay = stagger + i * increment
        const mergedStyle = {
          ...(child.props?.style ?? {}),
          animationDelay: `${delay}ms`,
        }
        const mergedClass = cn(
          'ed-rise',
          child.props?.className,
        )
        return cloneElement(child, {
          className: mergedClass,
          style: mergedStyle,
        })
      })
    : children

  return (
    <Tag
      className={cn('divide-y', divideClass, className)}
      {...props}
    >
      {rendered}
    </Tag>
  )
}
