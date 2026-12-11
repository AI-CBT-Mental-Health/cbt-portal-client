/**
 * @file Cấu trúc bảng của worksheet — thêm/xoá dòng và cột.
 *
 * Bài tập của giáo trình in sẵn một số dòng (SOLVED 4 dòng, mood chart 15 khung
 * giờ…), nhưng tham vấn viên thường cần bảng khác đi: thêm dòng cho bệnh nhân
 * có nhiều tình huống hơn, thêm cột cho một khía cạnh riêng. Module này sửa
 * **cấu trúc** đó và luôn giữ hai bất biến:
 *
 * 1. Mỗi ô nhập phải là một field trong `fields` — backend validate chéo hai
 *    phần (`parseWorksheetLayout`), thiếu field là bài giao bị từ chối.
 * 2. Không sửa tại chỗ: mọi hàm trả về `{ fields, layout }` mới, để React so
 *    sánh tham chiếu và bài đã giao trước đó không bị đổi theo.
 *
 * Ô chữ in sẵn của sách (`{ text }`) không phải ô nhập: thêm dòng không nhân
 * bản chữ đó, thêm cột không sinh field cho dòng chỉ có chữ.
 */

import { cellFieldId, cellText } from './worksheetCell'
import { mergeCellStyle } from './worksheetCellStyle'

/** Số dòng/cột tối đa backend chấp nhận (xem `worksheetLayout.ts`). */
export const MAX_TABLE_ROWS = 100
export const MAX_TABLE_COLUMNS = 20

let sequence = 0

/** Id mới cho field/dòng/cột, đảm bảo không trùng id đã có trong snapshot. */
function makeAllocator(fields, tables) {
  const used = new Set()
  for (const field of fields) used.add(field.id)
  for (const table of tables) {
    used.add(table.id)
    for (const column of table.columns) used.add(column.id)
    for (const row of table.rows) {
      used.add(row.id)
      for (const cell of row.cells) {
        const id = cellFieldId(cell)
        if (id) used.add(id)
      }
    }
  }
  return (prefix) => {
    sequence += 1
    let id = `${prefix}-${sequence.toString(36)}`
    while (used.has(id)) {
      sequence += 1
      id = `${prefix}-${sequence.toString(36)}`
    }
    used.add(id)
    return id
  }
}

/** Bản sao nông của style — `undefined` giữ nguyên là `undefined`. */
const cloneStyle = (style) => (style && typeof style === 'object' ? { ...style } : undefined)

const cloneFields = (fields) =>
  fields.map((field) => ({ ...field, style: cloneStyle(field.style) }))

const cloneTables = (tables) =>
  tables.map((table) => ({
    ...table,
    columns: table.columns.map((column) => ({ ...column, style: cloneStyle(column.style) })),
    rows: table.rows.map((row) => ({
      ...row,
      style: cloneStyle(row.style),
      cells: row.cells.map((cell) =>
        cell && typeof cell === 'object' ? { ...cell, style: cloneStyle(cell.style) } : cell,
      ),
    })),
  }))

/** Field id đang được các ô của bảng tham chiếu. */
function referencedFieldIds(tables) {
  const ids = new Set()
  for (const table of tables) {
    for (const row of table.rows) {
      for (const cell of row.cells) {
        const id = cellFieldId(cell)
        if (id) ids.add(id)
      }
    }
  }
  return ids
}

/**
 * Áp một phép sửa cấu trúc.
 *
 * `mutate` nhận bản sao `{ tables, fields, next }` — `next` sinh id mới không
 * trùng — sửa rồi trả lại `null` khi không có gì đổi (giữ nguyên tham chiếu).
 * Field của các ô đã bị bỏ được dọn ra khỏi `fields`; field không thuộc bảng
 * nào (mục ngoài bảng của sách như "Hành vi") được giữ.
 */
function structureOf(structure, mutate) {
  const fields = cloneFields(structure.fields ?? [])
  const tables = cloneTables(structure.layout?.tables ?? [])
  const before = referencedFieldIds(tables)
  const next = mutate({ tables, fields, next: makeAllocator(fields, tables) })
  if (!next) return structure
  const after = referencedFieldIds(next.tables)
  return {
    fields: next.fields.filter((field) => !before.has(field.id) || after.has(field.id)),
    layout: { ...structure.layout, tables: next.tables },
  }
}

const findTable = (tables, tableId) => tables.find((table) => table.id === tableId)

/** Cột này có ô nhập không (để cột mới của bảng dữ liệu cũng là ô nhập)? */
const isInputColumn = (table, columnIndex) =>
  table.rows.some((row) => Boolean(cellFieldId(row.cells[columnIndex])))

/**
 * Bảng này có ô nhập để sửa cấu trúc không.
 *
 * Bảng chữ in sẵn của sách (lưới "Danh sách tâm trạng") không có ô nào để
 * điền nên thêm/xoá dòng–cột chỉ làm hỏng hình in — ẩn công cụ cho bảng đó.
 * Bảng không có dòng thì vẫn sửa được (mỗi cột là một ô nhập).
 */
export function isInputTable(table) {
  if (!table.rows.length) return true
  return table.rows.some((row) => row.cells.some((cell) => Boolean(cellFieldId(cell))))
}

/**
 * Field mẫu của một cột — dòng mới phải cùng kiểu ô với dòng có sẵn (cột
 * "Tâm trạng (0–100)" là ô số, cột sự kiện là ô chữ dài). Không copy
 * `placeholder`: chữ in sẵn của sách gắn với đúng câu hỏi của dòng gốc.
 */
function columnFieldTemplate(table, columnIndex, fields) {
  for (const row of table.rows) {
    const id = cellFieldId(row.cells[columnIndex])
    if (!id) continue
    const field = fields.find((item) => item.id === id)
    if (!field) continue
    const {
      id: _id,
      label: _label,
      placeholder: _placeholder,
      required: _required,
      ...rest
    } = field
    return rest
  }
  return { type: 'textarea' }
}

/**
 * Thêm một dòng vào bảng.
 *
 * Cột đang có ô nhập → sinh field mới cho ô; cột chỉ có chữ in sẵn → để trống.
 */
export function addTableRow(structure, tableId, options = {}) {
  const { label = '' } = options
  return structureOf(structure, ({ tables, fields, next }) => {
    const table = findTable(tables, tableId)
    if (!table || table.rows.length >= MAX_TABLE_ROWS) return null
    const rowIndex = table.rows.length
    const row = {
      id: next(`${tableId}-row`),
      label,
      cells: table.columns.map((column, columnIndex) =>
        isInputColumn(table, columnIndex)
          ? next(`${tableId}-${column.id || `col-${columnIndex + 1}`}`)
          : null,
      ),
    }
    for (const [columnIndex, cell] of row.cells.entries()) {
      const id = cellFieldId(cell)
      if (!id) continue
      const columnLabel = table.columns[columnIndex]?.label || `Cột ${columnIndex + 1}`
      fields.push({
        id,
        label: `${columnLabel} — Dòng ${rowIndex + 1}`,
        ...columnFieldTemplate(table, columnIndex, fields),
        required: false,
      })
    }
    table.rows.push(row)
    return { tables, fields }
  })
}

/** Xoá một dòng (và field của các ô chỉ thuộc dòng đó). */
export function removeTableRow(structure, tableId, rowId) {
  return structureOf(structure, ({ tables, fields }) => {
    const table = findTable(tables, tableId)
    if (!table || table.rows.length <= 1) return null
    table.rows = table.rows.filter((row) => row.id !== rowId)
    return { tables, fields }
  })
}

/**
 * Thêm một cột vào bảng.
 *
 * Dòng đang có ô nhập → cột mới cũng là ô nhập; dòng chỉ có chữ in sẵn → để
 * trống, để lưới chữ của sách không bị chèn ô điền vào giữa.
 */
export function addTableColumn(structure, tableId, options = {}) {
  const { label } = options
  return structureOf(structure, ({ tables, fields, next }) => {
    const table = findTable(tables, tableId)
    if (!table || table.columns.length >= MAX_TABLE_COLUMNS) return null
    const column = {
      id: next(`${tableId}-col`),
      label: label ?? `Cột ${table.columns.length + 1}`,
    }
    table.columns.push(column)
    table.rows.forEach((row, rowIndex) => {
      const hasInput = row.cells.some((cell) => Boolean(cellFieldId(cell)))
      const cell = hasInput ? next(`${tableId}-${column.id}`) : null
      row.cells.push(cell)
      const id = cellFieldId(cell)
      if (!id) return
      fields.push({
        id,
        label: `${column.label} — Dòng ${rowIndex + 1}`,
        // Cột mới trên bảng số (thang điểm) mặc định là ô chữ: người dùng chỉ
        // vừa thêm một cột, chưa nói đó là thang điểm hay ô ghi chú.
        type: 'textarea',
        required: false,
      })
    })
    return { tables, fields }
  })
}

/** Xoá một cột (và field của các ô trong cột đó). */
export function removeTableColumn(structure, tableId, columnId) {
  return structureOf(structure, ({ tables, fields }) => {
    const table = findTable(tables, tableId)
    if (!table) return null
    const columnIndex = table.columns.findIndex((column) => column.id === columnId)
    if (columnIndex < 0 || table.columns.length <= 1) return null
    table.columns.splice(columnIndex, 1)
    for (const row of table.rows) row.cells.splice(columnIndex, 1)
    return { tables, fields }
  })
}

/** Đổi tiêu đề cột — chỉ đổi nhãn hiển thị, không đổi field id. */
export function renameTableColumn(structure, tableId, columnId, label) {
  return structureOf(structure, ({ tables, fields }) => {
    const table = findTable(tables, tableId)
    const column = table?.columns.find((item) => item.id === columnId)
    if (column) column.label = label
    return { tables, fields }
  })
}

/** Đổi nhãn dòng (cột nhãn bên trái hoặc ô nhãn đầu dòng) — không đổi field id. */
export function renameTableRow(structure, tableId, rowId, label) {
  return structureOf(structure, ({ tables, fields }) => {
    const table = findTable(tables, tableId)
    const row = table?.rows.find((item) => item.id === rowId)
    if (row) row.label = label
    return { tables, fields }
  })
}

/** Ô tại (dòng, cột) cùng bảng chứa nó — `null` khi không tồn tại. */
function locateCell(tables, tableId, rowId, columnIndex) {
  const table = findTable(tables, tableId)
  const row = table?.rows.find((item) => item.id === rowId)
  if (!table || !row || !Number.isInteger(columnIndex)) return null
  if (columnIndex < 0 || columnIndex >= table.columns.length) return null
  return { table, row }
}

/**
 * Ghi nội dung một ô — chữ mà người soạn nhìn thấy trong ô, kiểu Excel.
 *
 * Ba loại ô có nguồn nội dung khác nhau:
 *  - **ô nhập** (field id): chữ in trong ô là `placeholder` của field — sửa ô
 *    là sửa lời gợi ý mà bệnh nhân đọc. Đây là phần lớn ô của bài tập giáo
 *    trình (Thought Record in câu hỏi ngay trong ô).
 *  - **ô chữ in sẵn**: sửa `text` của ô.
 *  - **ô trống**: gõ chữ biến nó thành ô chữ; xoá hết chữ trả về ô trống (giữ
 *    định dạng nếu có).
 *
 * @param {{fields: object[], layout: object|null}} structure
 * @param {string} tableId
 * @param {string} rowId
 * @param {number} columnIndex
 * @param {string} text
 */
export function setCellContent(structure, tableId, rowId, columnIndex, text) {
  return structureOf(structure, ({ tables, fields }) => {
    const found = locateCell(tables, tableId, rowId, columnIndex)
    if (!found) return null
    const { row } = found
    const current = row.cells[columnIndex] ?? null
    const nextText = typeof text === 'string' ? text.slice(0, 500) : ''

    const fieldId = cellFieldId(current)
    if (fieldId) {
      const field = fields.find((item) => item.id === fieldId)
      if (!field) return null
      if (nextText.trim()) field.placeholder = nextText
      else delete field.placeholder
      return { tables, fields }
    }

    const style = current && typeof current === 'object' ? current.style : undefined
    if (!nextText.trim()) {
      row.cells[columnIndex] = style ? { text: '', style } : null
      return { tables, fields }
    }
    row.cells[columnIndex] = style ? { text: nextText, style } : { text: nextText }
    return { tables, fields }
  })
}

/**
 * Áp định dạng lên một ô (in đậm, cỡ chữ, màu nền, căn ngang…).
 *
 * Ô nhập → style nằm ở **field**, để form của bệnh nhân và bản duyệt bài nộp
 * render cùng một định dạng. Ô chữ in sẵn / ô trống → style nằm ngay trên ô.
 * Ô trống có định dạng trở thành `{ text: '', style }` — Excel cũng cho phép
 * tô màu một ô rỗng.
 *
 * @param {{fields: object[], layout: object|null}} structure
 * @param {string} tableId
 * @param {string} rowId
 * @param {number} columnIndex
 * @param {object} patch — `{ bold?, italic?, underline?, strike?, align?, fontSize?, color?, background? }`
 */
export function setCellStyle(structure, tableId, rowId, columnIndex, patch) {
  return structureOf(structure, ({ tables, fields }) => {
    const found = locateCell(tables, tableId, rowId, columnIndex)
    if (!found) return null
    const { row } = found
    const current = row.cells[columnIndex] ?? null
    const fieldId = cellFieldId(current)
    if (fieldId) {
      const field = fields.find((item) => item.id === fieldId)
      if (!field) return null
      const style = mergeCellStyle(field.style, patch)
      if (style) field.style = style
      else delete field.style
      return { tables, fields }
    }
    const text = cellText(current) ?? ''
    const style = mergeCellStyle(current?.style, patch)
    if (!style && !text) {
      row.cells[columnIndex] = null
      return { tables, fields }
    }
    row.cells[columnIndex] = style ? { text, style } : { text }
    return { tables, fields }
  })
}
