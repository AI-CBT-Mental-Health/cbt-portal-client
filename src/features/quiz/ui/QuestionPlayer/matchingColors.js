/**
 * @file matchingColors — palette màu cho từng cặp ở câu hỏi "Nối".
 *
 * Tách riêng khỏi component để:
 * 1. `react-refresh` không báo lỗi (1 file chỉ export component).
 * 2. Test được thuần tuý không cần render React.
 */

/**
 * Palette 8 màu phân biệt rõ. Mỗi cặp luôn đi kèm SỐ THỨ TỰ nên người mù
 * màu vẫn dùng được (không phụ thuộc màu đơn thuần).
 * @type {ReadonlyArray<{stroke: string, fill: string, text: string}>}
 */
export const PAIR_COLORS = [
  { stroke: '#2D8B8B', fill: '#e6f4f3', text: '#1a5a5a' }, // teal
  { stroke: '#B45309', fill: '#FEF3C7', text: '#92400E' }, // amber
  { stroke: '#7C3AED', fill: '#EDE9FE', text: '#5B21B6' }, // violet
  { stroke: '#DB2777', fill: '#FCE7F3', text: '#9D174D' }, // pink
  { stroke: '#0891B2', fill: '#CFFAFE', text: '#155E75' }, // cyan
  { stroke: '#CA8A04', fill: '#FEF9C3', text: '#854D0E' }, // yellow
  { stroke: '#4F46E5', fill: '#E0E7FF', text: '#3730A3' }, // indigo
  { stroke: '#16A34A', fill: '#DCFCE7', text: '#166534' }, // green
]

/**
 * Màu cho cặp thứ `index`. index âm / thập phân / NaN đều hợp lệ —
 * quay vòng về palette, không bao giờ trả `undefined`.
 * @param {number} index
 * @returns {{stroke: string, fill: string, text: string}}
 */
export function colorForPair(index) {
  const len = PAIR_COLORS.length
  const safe = Number.isFinite(index) ? Math.trunc(index) : 0
  const i = ((safe % len) + len) % len
  return PAIR_COLORS[i]
}
