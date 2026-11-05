/**
 * @file gridMetrics — đo "hình học" của 1 grid (chiều cao item, khoảng cách
 * giữa 2 hàng) để `ScrollView` chia trang mà KHÔNG cắt đôi 1 hàng.
 *
 * ## VÌ SAO CẦN
 *
 * `chunkByHeight` chia trang theo tổng CHIỀU CAO → không biết grid có bao nhiêu
 * cột → ranh giới trang có thể rơi giữa 1 hàng (vd 5 card, grid 3 cột → trang
 * 1 vẽ 3 card, trang 2 vẽ 2 card dở). Muốn chia theo hàng thì phải biết:
 *  - chiều cao từng ITEM (để suy ra chiều cao từng HÀNG),
 *  - khoảng cách giữa 2 hàng (`row-gap`) — nó chiếm chỗ trong viewport nên
 *    phải trừ ra khi tính "số hàng lấp đầy khung cuộn".
 *
 * ## CÁCH ĐO
 *
 * Grid container là element có `display: grid` — tìm bằng computed style, không
 * cần caller đánh dấu (caller chỉ cần nói "list này có N cột").
 *
 * Grid ITEM là **direct child** của grid container → chiều cao item đo trực
 * tiếp được. Chiều cao 1 HÀNG = max chiều cao item trong hàng (CSS Grid mặc
 * định `align-items: stretch`).
 *
 * @file features/list-view/domain/gridMetrics.js
 */

/**
 * Element này có phải grid container không?
 *
 * - Browser thật: computed style `display: grid`.
 * - jsdom / môi trường không nạp CSS: computed style luôn là `block` → dùng
 *   class Tailwind `grid` làm tín hiệu dự phòng.
 *
 * @param {Element} el
 * @returns {boolean}
 */
export function isGridElement(el) {
  if (!el) return false
  try {
    if (window.getComputedStyle?.(el)?.display === 'grid') return true
  } catch {
    // jsdom có thể ném khi element không gắn vào document → bỏ qua.
  }
  return el.classList?.contains('grid') === true
}

/**
 * Tìm grid container trong 1 trang.
 *
 * Dò 1 cấp trước (grid thường là con trực tiếp của `<section>` trang), sau
 * đó mới dò sâu 1 cấp nữa — đủ cho các wrapper thông dụng mà không quét
 * toàn bộ cây DOM.
 *
 * @param {Element} section — element chứa nội dung 1 trang
 * @returns {Element|null}
 */
export function findGridContainer(section) {
  if (!section) return null

  const children = Array.from(section.children ?? [])
  for (const el of children) {
    if (isGridElement(el)) return el
  }
  for (const el of children) {
    for (const nested of Array.from(el.children ?? [])) {
      if (isGridElement(nested)) return nested
    }
  }
  return null
}

/**
 * Đọc 1 giá trị gap của CSS (dạng "24px" / "1.5rem" / "normal").
 *
 * @param {string} value — giá trị raw từ computed style
 * @returns {number} — px, 0 nếu không đọc được
 */
export function parseGap(value) {
  const text = String(value ?? '').trim()
  if (!text || text === 'normal') return 0
  const px = Number.parseFloat(text)
  if (!Number.isFinite(px)) return 0
  // `rem` cần quy đổi; `px` là phổ biến nhất với Tailwind (`gap-6` → 24px).
  if (text.endsWith('rem')) return px * 16
  return px
}

/**
 * Đo toàn bộ grid item của các trang trong 1 lần.
 *
 * Item của các trang nằm CẠNH NHAU trong list gốc (mỗi trang là 1 slice liên
 * tiếp) → thứ tự đo ra khớp với thứ tự `items` của caller.
 *
 * @param {Element} container — vùng cuộn (chứa các `<section>` trang)
 * @param {number} [columns] — số cột, dùng để suy ra `row-gap` khi computed
 *   style không có (jsdom)
 * @returns {{ heights: number[], rowGap: number }} — `heights` theo thứ tự item
 *   trong list gốc; `rowGap` = khoảng cách giữa 2 hàng (px)
 */
export function measureGridItems(container, columns = 1) {
  const result = { heights: [], rowGap: 0 }
  if (!container) return result

  const sections = Array.from(container.querySelectorAll('[data-scrollview-page]'))
  const items = []
  let computedGap = 0

  for (const section of sections) {
    const grid = findGridContainer(section)
    if (!grid) continue

    if (computedGap === 0) {
      try {
        computedGap = parseGap(window.getComputedStyle?.(grid)?.rowGap)
      } catch {
        computedGap = 0
      }
    }
    for (const child of Array.from(grid.children ?? [])) {
      items.push(child)
    }
  }

  const rects = items.map((el) => el.getBoundingClientRect())
  result.heights = rects.map((rect) => rect.height)

  if (computedGap > 0) {
    result.rowGap = computedGap
    return result
  }

  // Không có computed style (jsdom) → suy ra `row-gap` từ vị trí item:
  // item thứ `columns` nằm ở hàng kế tiếp → gap = top(hàng sau) − đáy hàng trước.
  const cols = Math.max(1, Math.floor(Number(columns)) || 1)
  if (rects.length > cols) {
    const firstRowHeight = rects.slice(0, cols).reduce((max, r) => Math.max(max, r.height), 0)
    const gap = rects[cols].top - (rects[0].top + firstRowHeight)
    if (Number.isFinite(gap) && gap > 0) result.rowGap = gap
  }

  return result
}
