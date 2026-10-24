import { Children, cloneElement, isValidElement } from 'react'

import { EditorialListContext } from './EditorialListContext'
import { EditorialRow } from './EditorialRow'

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
 * sẽ tự gắn `style.animationDelay` = stagger + i * increment cho mỗi row.
 *
 * ## Vì sao phải ép row thành `<li>`
 *
 * `<ol>` chỉ chứa được `<li>` — HTML không hợp lệ khi `<ol>` bọc `<div>`.
 * Trước đây `EditorialRow` render `<div>` nên DOM ra `<ol><div>…</div></ol>`:
 * trình duyệt phải "vá" cấu trúc, mất ngữ nghĩa "danh sách" trong
 * accessibility tree (screen reader không còn đọc "mục 1 / mục 2").
 *
 * Giờ component ép mỗi `EditorialRow` thành `<li>` và tự thêm `role="list"`
 * cho container vì Tailwind v4 preflight đặt `list-style: none` → Safari và
 * một số AT coi `<ol>` không còn là list.
 *
 * @example
 *   <EditorialRowList stagger={120} increment={60}>
 *     <EditorialRow>Row 1</EditorialRow>
 *     <EditorialRow>Row 2</EditorialRow>
 *   </EditorialRowList>
 *
 * @example — bọc trong khung cuộn cố định (danh sách dài):
 *   <EditorialRowList scroll="Danh sách bệnh nhân" stagger={120}>
 *     …
 *   </EditorialRowList>
 */
export function EditorialRowList({
  as = 'ol',
  divideColor = 'slate',
  stagger,
  increment = 60,
  /**
   * Bật khung cuộn cố định (ListView) — danh sách dài KHÔNG được phình
   * chiều cao của `section` ra theo số item.
   *
   * `scroll` nhận:
   *  - `true` → khung cuộn với `aria-label` mặc định "Danh sách".
   *  - `string` → khung cuộn với `aria-label` = chuỗi đó.
   *
   * Khung cuộn có `role="region"` + `tabIndex={0}` để người dùng bàn phím /
   * screen reader tới được vùng cuộn (không chỉ cuộn bằng chuột).
   */
  scroll = false,
  scrollLabel = 'Danh sách',
  maxHeight = '70vh',
  children,
  className,
  ...props
}) {
  const divideClass = DIVIDE_COLORS[divideColor] ?? DIVIDE_COLORS.slate
  const Tag = as
  const isListTag = as === 'ol' || as === 'ul'

  const rendered = Children.toArray(children).map((child, i) => {
    if (!isValidElement(child)) return child

    // Chỉ ép `<li>` cho `EditorialRow` — không ép lên thẻ DOM gốc (`<li>`,
    // `<div>`…) để tránh React cảnh báo "unknown prop `as` on DOM element".
    const isEditorialRow = child.type === EditorialRow
    const patch = {}
    if (isEditorialRow) patch.as = 'li'

    if (stagger != null) {
      const delay = stagger + i * increment
      patch.style = {
        ...(child.props?.style ?? {}),
        animationDelay: `${delay}ms`,
      }
      patch.className = cn('ed-rise', child.props?.className)
    }

    return cloneElement(child, patch)
  })

  const list = (
    <Tag
      className={cn('divide-y', divideClass, className)}
      role={isListTag ? 'list' : undefined}
      {...props}
    >
      {/*
        Bọc context để mọi `EditorialRow` nằm trong list (kể cả bọc trong
        component riêng như `<ClientRow>`) tự render `<li>` → `<ol><li>…</li></ol>`
        hợp lệ, `divide-y` áp đúng, và section không phình theo số item.
      */}
      <EditorialListContext.Provider value>
        {rendered}
      </EditorialListContext.Provider>
    </Tag>
  )

  if (!scroll) return list

  /**
   * Khung cuộn cố định — ListView: toàn bộ item nằm trong 1 danh sách dọc
   * có chiều cao giới hạn, section bên ngoài không phình theo số item.
   */
  return (
    <div
      role="region"
      aria-label={typeof scroll === 'string' ? scroll : scrollLabel}
      tabIndex={0}
      className="max-h-[70vh] overflow-y-auto overscroll-contain border border-slate-200/80 bg-slate-50/40"
      style={{ maxHeight }}
    >
      {list}
    </div>
  )
}
