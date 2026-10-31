import { Children, cloneElement, isValidElement, useMemo } from 'react'

import { EditorialListContext } from './EditorialListContext'
import { EditorialRow } from './EditorialRow'

import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { cn } from '@/lib/utils'

// Hairline giống list iOS (và `cbt-surface` của client): đen 6% thay cho
// slate-200 đặc, để vạch tự hoà vào bề mặt.
const DIVIDE_COLORS = {
  slate: 'divide-slate-900/[0.06]',
  rose: 'divide-rose-900/[0.08]',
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
 * ## `scroll` — khung cuộn có phân trang (ScrollView)
 *
 * `scroll` bật **ScrollView**: khung cuộn có chiều cao CỐ ĐỊNH, nội dung
 * được chia thành các "trang" (`<section>`), mỗi trang có `scroll-snap-align`
 * → mỗi lần cuộn khung "hút" và dừng đúng đầu trang (giống TikTok).
 *
 * Không dùng `max-h + overflow-y-auto` vì cách đó chỉ cuộn trong 1 khum:
 * nội dung bị cắt ở giữa, không có "trang", không có điểm dừng.
 *
 * @example
 *   <EditorialRowList stagger={120} increment={60}>
 *     <EditorialRow>Row 1</EditorialRow>
 *     <EditorialRow>Row 2</EditorialRow>
 *   </EditorialRowList>
 *
 * @example — bọc trong khung cuộn phân trang (danh sách dài):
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
   * Bật khung cuộn phân trang (ScrollView) — danh sách dài KHÔNG được phình
   * chiều cao của `section` ra theo số item.
   *
   * `scroll` nhận:
   *  - `true` → khung cuộn với `aria-label` mặc định "Danh sách".
   *  - `string` → khung cuộn với `aria-label` = chuỗi đó.
   */
  scroll = false,
  scrollLabel = 'Danh sách',
  /** Chiều cao khung cuộn — CSS length. Mặc định bám viewport. */
  scrollHeight = 'min(70vh, 640px)',
  /** Gọi khi cần tải trang kế tiếp (cursor pagination). */
  onLoadMore,
  /** Còn dữ liệu để tải không. */
  hasMore = false,
  /** Đang tải trang kế tiếp. */
  isLoadingMore = false,
  /** Render loading ở cuối list. */
  loadingFallback = null,
  /** Báo trang đang xem (0-based). */
  onPageChange,
  /**
   * Hiện pagination dots bên cạnh khung cuộn.
   *
   * Mặc định `false` — đa số list là 1 trang duy nhất, dots thừa gây rác UI.
   */
  showPageDots = false,
  children,
  className,
  ...props
}) {
  const divideClass = DIVIDE_COLORS[divideColor] ?? DIVIDE_COLORS.slate
  const Tag = as
  // Inset grouped: một bề mặt trắng bo góc chứa cả nhóm, hairline giữa các hàng.
  const surfaceClass = 'cbt-surface overflow-hidden'
  const isListTag = as === 'ol' || as === 'ul'

  const rendered = useMemo(
    () =>
      Children.toArray(children).map((child, i) => {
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
      }),
    [children, stagger, increment],
  )

  /**
   * Render `<ol>` cho 1 trang.
   *
   * Bọc context để mọi `EditorialRow` nằm trong list (kể cả bọc trong
   * component riêng như `<ClientRow>`) tự render `<li>` → `<ol><li>…</li></ol>`
   * hợp lệ, `divide-y` áp đúng, và section không phình theo số item.
   *
   * @param {Array} items — row của trang này
   * @param {number} _pageIndex — index trang (0-based), không dùng
   * @param {number} _offset — index gốc của row đầu trang trong list gốc
   */
  const renderList = (items, _pageIndex, _offset) => (
    <Tag
      className={cn('divide-y', divideClass, !scroll && surfaceClass, className)}
      role={isListTag ? 'list' : undefined}
      // Trong chế độ scroll, prop DOM của caller áp lên **khung cuộn** (một
      // element duy nhất) chứ không lặp lại trên từng trang — nếu không,
      // `id`/`aria-*` sẽ bị trùng ở mọi trang.
      {...(scroll ? {} : props)}
    >
      <EditorialListContext.Provider value>{items}</EditorialListContext.Provider>
    </Tag>
  )

  if (!scroll) return renderList(rendered)

  /**
   * Khung cuộn phân trang — ScrollView: chiều cao cố định, nội dung chia
   * thành các "trang" có điểm neo snap.
   */
  return (
    <ScrollView
      label={typeof scroll === 'string' ? scroll : scrollLabel}
      height={scrollHeight}
      items={rendered}
      className={surfaceClass}
      renderPage={renderList}
      onLoadMore={onLoadMore}
      hasMore={hasMore}
      isLoadingMore={isLoadingMore}
      loadingFallback={loadingFallback}
      onPageChange={onPageChange}
      showPageDots={showPageDots}
      // Prop DOM của caller (`id`, `aria-*`, `data-*`…) áp lên khung cuộn —
      // 1 element duy nhất, không lặp lên từng trang.
      {...props}
    />
  )
}
