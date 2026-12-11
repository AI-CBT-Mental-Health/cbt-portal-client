/**
 * @file Định dạng của một ô worksheet — tập con của "Format Cells" trong Excel.
 *
 * Bảng bài tập của giáo trình không chỉ là lưới trống: tiêu đề in đậm, ô gợi ý
 * in nghiêng, cột điểm canh giữa, ô ghi chú nền vàng. Tham vấn viên cần chỉnh
 * những thứ đó ngay trên bảng lúc giao bài, giống thao tác quen thuộc ở Excel.
 *
 * ## Vì sao danh sách thuộc tính đóng
 *
 * Style được lưu **trong snapshot** và render lại ở form của bệnh nhân, bản
 * duyệt bài nộp và trang xem lại. Nếu cho phép CSS tuỳ ý thì một giá trị lạ
 * (hay `url()`, `expression()`) sẽ đi thẳng vào DOM của người bệnh. Vì vậy chỉ
 * những thuộc tính dưới đây tồn tại, và màu chỉ nhận `#rrggbb`.
 *
 * Backend validate đúng danh sách này (`worksheetLayout.ts`).
 */

/** Cỡ chữ mặc định của ô — bằng cỡ chữ form (`text-sm`). */
export const DEFAULT_CELL_FONT_SIZE = 14
export const MIN_CELL_FONT_SIZE = 8
export const MAX_CELL_FONT_SIZE = 32

/** Các cỡ chữ chọn nhanh trong thanh định dạng. */
export const CELL_FONT_SIZES = [10, 12, 14, 16, 18, 20, 24]

/** Màu chữ — tông đậm, đủ tương phản trên nền sáng. */
export const CELL_TEXT_COLORS = [
  '#0f172a',
  '#475569',
  '#94a3b8',
  '#dc2626',
  '#ea580c',
  '#ca8a04',
  '#16a34a',
  '#0d9488',
  '#2563eb',
  '#7c3aed',
  '#db2777',
  '#92400e',
]

/** Màu nền — tông nhạt để chữ đậm vẫn đọc được (AA). */
export const CELL_FILL_COLORS = [
  '#fef08a',
  '#fde68a',
  '#fed7aa',
  '#fecaca',
  '#fbcfe8',
  '#e9d5ff',
  '#c7d2fe',
  '#bfdbfe',
  '#a5f3fc',
  '#bbf7d0',
  '#d9f99d',
  '#e2e8f0',
]

/** Giá trị mà thuộc tính boolean có thể nhận trong `mergeCellStyle`. */
const TOGGLE_KEYS = ['bold', 'italic', 'underline', 'strike']

/** `true` là bật, `false` là tắt, `undefined` là **để nguyên**. */
function applyToggle(style, key, value) {
  if (typeof value !== 'boolean') return
  if (value) style[key] = true
  else delete style[key]
}

/** Chuẩn hoá style về object mới, bỏ khoá rỗng — `null` khi không còn gì. */
export function normalizeCellStyle(style) {
  if (!style || typeof style !== 'object') return null
  const next = {}
  for (const key of TOGGLE_KEYS) if (style[key] === true) next[key] = true
  if (style.align === 'left' || style.align === 'center' || style.align === 'right') {
    next.align = style.align
  }
  if (typeof style.fontSize === 'number' && Number.isFinite(style.fontSize)) {
    next.fontSize = Math.min(
      MAX_CELL_FONT_SIZE,
      Math.max(MIN_CELL_FONT_SIZE, Math.round(style.fontSize)),
    )
  }
  if (typeof style.color === 'string' && /^#[0-9a-f]{6}$/i.test(style.color))
    next.color = style.color
  if (typeof style.background === 'string' && /^#[0-9a-f]{6}$/i.test(style.background)) {
    next.background = style.background
  }
  return Object.keys(next).length ? next : null
}

/**
 * Áp một mẩu thay đổi lên style hiện tại.
 *
 * Bất biến: không sửa `style` đầu vào — trả về object mới (hoặc `null` khi
 * style rỗng, để snapshot không phình các object `{}`).
 *
 * @param {object|null|undefined} style
 * @param {object} patch — `{ bold?, italic?, align?, fontSize?, color?, background? }`
 * @returns {object|null}
 */
export function mergeCellStyle(style, patch) {
  const next = { ...normalizeCellStyle(style) }
  if (!patch || typeof patch !== 'object') return normalizeCellStyle(next)
  for (const key of TOGGLE_KEYS) applyToggle(next, key, patch[key])
  if ('align' in patch) {
    if (patch.align === 'left' || patch.align === 'center' || patch.align === 'right') {
      next.align = patch.align
    } else {
      delete next.align
    }
  }
  if ('fontSize' in patch) {
    if (typeof patch.fontSize === 'number' && Number.isFinite(patch.fontSize)) {
      next.fontSize = patch.fontSize
    } else {
      delete next.fontSize
    }
  }
  if ('color' in patch) {
    if (typeof patch.color === 'string' && patch.color) next.color = patch.color
    else delete next.color
  }
  if ('background' in patch) {
    if (typeof patch.background === 'string' && patch.background) next.background = patch.background
    else delete next.background
  }
  return normalizeCellStyle(next)
}

/**
 * Style của ô → object CSS cho React.
 *
 * Bỏ qua `undefined` để không ghi đè class của bảng (Tailwind) bằng giá trị
 * rỗng. Không trả `null` khi style rỗng: caller luôn spread được.
 *
 * @param {object|null|undefined} style
 * @returns {import('react').CSSProperties}
 */
export function cellStyleToCss(style) {
  const normalized = normalizeCellStyle(style)
  if (!normalized) return {}
  /** @type {import('react').CSSProperties} */
  const css = {}
  if (normalized.bold) css.fontWeight = 600
  if (normalized.italic) css.fontStyle = 'italic'
  const decorations = []
  if (normalized.underline) decorations.push('underline')
  if (normalized.strike) decorations.push('line-through')
  if (decorations.length) css.textDecoration = decorations.join(' ')
  if (normalized.align) css.textAlign = normalized.align
  if (normalized.fontSize) css.fontSize = `${normalized.fontSize}px`
  if (normalized.color) css.color = normalized.color
  if (normalized.background) css.backgroundColor = normalized.background
  return css
}

/** Style có đang bật một thuộc tính boolean không (để tô sáng nút trên toolbar). */
export function styleHas(style, key) {
  return normalizeCellStyle(style)?.[key] === true
}
