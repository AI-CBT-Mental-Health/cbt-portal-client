/**
 * @file Vùng chọn nhiều ô của bảng worksheet — hình chữ nhật kiểu Excel.
 *
 * Excel chọn ô bằng một **mỏ neo** (ô bấm đầu tiên) và một **ô đang trỏ**:
 * kéo chuột hay Shift+bấm chỉ di chuyển ô đang trỏ, mỏ neo đứng yên. Hình chữ
 * nhật giữa hai ô đó là vùng đang chọn, nên chọn ngược lên hay sang trái vẫn
 * đúng.
 *
 * Module này chỉ là hình học thuần: không React, không đụng tới snapshot. UI
 * giữ state `{ tableId, anchor, focus }`, domain đổi nó thành danh sách ô để
 * tô định dạng hoặc xoá nội dung hàng loạt.
 *
 * @typedef {{ rowIndex: number, columnIndex: number }} CellPoint
 * @typedef {{ tableId: string, anchor: CellPoint, focus: CellPoint }} CellSelection
 * @typedef {{ rowStart: number, rowEnd: number, columnStart: number, columnEnd: number }} CellRect
 */

/**
 * Hình chữ nhật bao hai điểm — luôn chuẩn hoá để `rowStart <= rowEnd`.
 *
 * @param {CellPoint} anchor
 * @param {CellPoint} focus
 * @returns {CellRect}
 */
export function selectionRect(anchor, focus) {
  return {
    rowStart: Math.min(anchor.rowIndex, focus.rowIndex),
    rowEnd: Math.max(anchor.rowIndex, focus.rowIndex),
    columnStart: Math.min(anchor.columnIndex, focus.columnIndex),
    columnEnd: Math.max(anchor.columnIndex, focus.columnIndex),
  }
}

/** Số ô của hình chữ nhật — 1 nghĩa là chọn một ô như trước đây. */
export function rectCellCount(rect) {
  if (!rect) return 0
  return (rect.rowEnd - rect.rowStart + 1) * (rect.columnEnd - rect.columnStart + 1)
}

/**
 * Ô có nằm trong vùng chọn không — dùng để tô nền vùng chọn khi render.
 *
 * @param {CellRect|null} rect
 * @param {CellPoint} point
 */
export function rectContains(rect, point) {
  if (!rect) return false
  return (
    point.rowIndex >= rect.rowStart &&
    point.rowIndex <= rect.rowEnd &&
    point.columnIndex >= rect.columnStart &&
    point.columnIndex <= rect.columnEnd
  )
}

/** Vùng chọn của một selection, hoặc `null` khi chưa chọn gì. */
export function selectionToRect(selection) {
  if (!selection) return null
  return selectionRect(selection.anchor, selection.focus)
}

/**
 * Danh sách ô của vùng chọn, theo thứ tự dòng rồi cột.
 *
 * Bỏ qua ô nằm ngoài biên bảng (VD kéo chuột quá mép khi bảng vừa bị xoá cột)
 * — caller không phải tự kiểm tra biên.
 *
 * @param {CellSelection|null} selection
 * @param {{ rows: Array<{ id: string }>, columns: Array<{ id?: string }> }} table
 * @returns {Array<{ rowId: string, rowIndex: number, columnIndex: number }>}
 */
export function selectionCells(selection, table) {
  const rect = selectionToRect(selection)
  if (!rect || !table) return []
  const cells = []
  for (let rowIndex = rect.rowStart; rowIndex <= rect.rowEnd; rowIndex += 1) {
    const row = table.rows[rowIndex]
    if (!row) continue
    for (let columnIndex = rect.columnStart; columnIndex <= rect.columnEnd; columnIndex += 1) {
      if (columnIndex < 0 || columnIndex >= table.columns.length) continue
      cells.push({ rowId: row.id, rowIndex, columnIndex })
    }
  }
  return cells
}

/** Ô đang trỏ (góc cuối của vùng chọn) — ô nhận con trỏ soạn thảo. */
export function selectionFocus(selection) {
  return selection ? selection.focus : null
}

/**
 * Mô tả vùng chọn cho nhãn truy cập của thanh định dạng.
 *
 * @param {CellRect|null} rect
 * @param {string[]} columnLabels
 * @param {number} [rowOffset] — số cột nhãn đứng trước lưới (bảng có cột "Mục")
 * @returns {string}
 */
export function describeRect(rect, columnLabels, rowOffset = 0) {
  if (!rect) return ''
  const count = rectCellCount(rect)
  if (count === 1) {
    const label = columnLabels[rect.columnStart] || `Cột ${rect.columnStart + 1}`
    return `${label}, dòng ${rect.rowStart + 1}`
  }
  const first = columnLabels[rect.columnStart] || `Cột ${rect.columnStart + 1 + rowOffset}`
  const last = columnLabels[rect.columnEnd] || `Cột ${rect.columnEnd + 1 + rowOffset}`
  const rows =
    rect.rowStart === rect.rowEnd
      ? `dòng ${rect.rowStart + 1}`
      : `dòng ${rect.rowStart + 1}–${rect.rowEnd + 1}`
  const columns = rect.columnStart === rect.columnEnd ? first : `${first}–${last}`
  return `${count} ô (${columns}, ${rows})`
}
