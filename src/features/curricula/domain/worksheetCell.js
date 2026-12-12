/**
 * @file Ô và bảng của layout worksheet — dùng chung cho form và phần sửa cấu
 * trúc bảng.
 *
 * `cells[i]` của một dòng là một trong ba dạng:
 *  - id field (chuỗi) → ô nhập,
 *  - `{ text }` → chữ in sẵn của sách, không nhập,
 *  - `null` → ô trống.
 *
 * Mọi chữ hiển thị đọc qua `normalizeWorksheetTables` đều đã bỏ dấu trang in
 * của sách (`(tr.158)`, `tr. 145`…): snapshot cũ trong DB còn số trang thì
 * người dùng vẫn không thấy — số trang không có nghĩa với người làm bài.
 */

import { withoutBookPages } from './bookDisplay'


/** Chữ in sẵn của ô, hoặc `null`. */
export function cellText(cell) {
  return cell && typeof cell === 'object' && typeof cell.text === 'string' ? cell.text : null
}

/** Field id của ô, hoặc `null` khi ô trống / ô chữ. */
export function cellFieldId(cell) {
  return typeof cell === 'string' && cell ? cell : null
}

/**
 * Style của ô tại (dòng, cột) — đọc từ field nếu là ô nhập, từ ô nếu là chữ /
 * ô trống. `null` khi không có định dạng hoặc ô không tồn tại.
 *
 * @param {{fields?: object[], layout?: object|null}} snapshot
 * @param {{tableId: string, rowId: string, columnIndex: number}|null} cell
 * @returns {object|null}
 */
export function cellStyleAt(snapshot, cell) {
  if (!cell) return null
  const tables = normalizeWorksheetTables(snapshot?.layout)
  const table = tables.find((item) => item.id === cell.tableId)
  const row = table?.rows.find((item) => item.id === cell.rowId)
  const value = row?.cells?.[cell.columnIndex] ?? null
  const fieldId = cellFieldId(value)
  if (fieldId) return (snapshot?.fields || []).find((field) => field.id === fieldId)?.style ?? null
  return value && typeof value === 'object' ? (value.style ?? null) : null
}

/**
 * Chữ hiện trong ô tại (dòng, cột): chữ in sẵn của sách, hoặc — với ô nhập —
 * gợi ý in trong ô mà bệnh nhân đọc (`placeholder`). Nhờ vậy tham vấn viên
 * "gõ vào ô" được ở mọi ô, kể cả ô trả lời.
 *
 * @param {{fields?: object[], layout?: object|null}} snapshot
 * @param {{tableId: string, rowId: string, columnIndex: number}|null} cell
 * @returns {string}
 */
export function cellTextAt(snapshot, cell) {
  if (!cell) return ''
  const tables = normalizeWorksheetTables(snapshot?.layout)
  const table = tables.find((item) => item.id === cell.tableId)
  const row = table?.rows.find((item) => item.id === cell.rowId)
  const value = row?.cells?.[cell.columnIndex] ?? null
  const fieldId = cellFieldId(value)
  if (fieldId) {
    const field = (snapshot?.fields || []).find((item) => item.id === fieldId)
    return typeof field?.placeholder === 'string' ? field.placeholder : ''
  }
  return cellText(value) ?? ''
}

/**
 * Editable cell key — đủ để so sánh "cùng một ô" giữa các lần render.
 *
 * @param {{tableId: string, rowId: string, columnIndex: number}|null} cell
 */
export function cellKey(cell) {
  return cell ? `${cell.tableId}\u0000${cell.rowId}\u0000${cell.columnIndex}` : ''
}

/**
 * Chuẩn hoá layout về danh sách bảng.
 *
 * Backend lưu layout chuẩn `{ type: 'table', tables: [...] }`
 * (`api-cbt-portal-client/.../worksheetLayout.ts`). Dữ liệu cũ chỉ có
 * `columns`/`rows` phẳng được đọc như một bảng duy nhất; `cells` khi đó không
 * có nghĩa là tài liệu cũ không nói ô nào chứa field nào, nên dòng đầu dùng
 * field của cột.
 *
 * Tiêu đề bảng, nhãn cột/dòng và chữ in sẵn trong ô đều đi qua
 * `withoutBookPages` — snapshot cũ trong DB vẫn còn `(tr.158)`, và dấu trang
 * in không có ý nghĩa với người làm bài.
 */
export function normalizeWorksheetTables(layout) {
  if (!layout || layout.type !== 'table') return []
  const withCells = (table, tableIndex) => {
    const columns = Array.isArray(table.columns)
      ? table.columns.map((column) => ({ ...column, label: withoutBookPages(column.label || '') }))
      : []
    return {
      id: table.id || `table-${tableIndex + 1}`,
      title: withoutBookPages(table.title || ''),
      columns,
      rows: (Array.isArray(table.rows) ? table.rows : []).map((row, index) => ({
        id: row.id || `row-${index + 1}`,
        label: withoutBookPages(row.label || ''),
        // Chiều cao cố định do tham vấn viên kéo trên bảng; thiếu thì dòng tự giãn.
        height: typeof row.height === 'number' ? row.height : undefined,
        cells: Array.isArray(row.cells)
          ? row.cells.map(stripCellPageMarkers)
          : columns.map((column) => (index === 0 ? column.id : null)),
      })),
    }
  }
  if (Array.isArray(layout.tables) && layout.tables.length) {
    return layout.tables.map(withCells)
  }
  if (!Array.isArray(layout.columns) || !layout.columns.length) return []
  return [withCells({ columns: layout.columns, rows: layout.rows || [] }, 0)]
}

/** Ô chữ in sẵn của sách: bỏ dấu trang in, giữ nguyên style. */
function stripCellPageMarkers(cell) {
  if (!cell || typeof cell !== 'object' || typeof cell.text !== 'string') return cell
  return { ...cell, text: withoutBookPages(cell.text) }
}
