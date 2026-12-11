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
import { mergeCellStyle, normalizeCellStyle } from './worksheetCellStyle'

/** Số dòng/cột tối đa backend chấp nhận (xem `worksheetLayout.ts`). */
export const MAX_TABLE_ROWS = 100
export const MAX_TABLE_COLUMNS = 20

/** Biên kích thước cột/dòng (px) — bằng đúng biên backend. */
export const MIN_TABLE_COLUMN_WIDTH = 32
export const MAX_TABLE_COLUMN_WIDTH = 900
export const MIN_TABLE_ROW_HEIGHT = 24
export const MAX_TABLE_ROW_HEIGHT = 900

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
  return structureOf(structure, ({ tables, fields }) =>
    applyStylePatch(tables, fields, tableId, rowId, columnIndex, patch) ? { tables, fields } : null,
  )
}

/**
 * Áp định dạng lên **nhiều** ô cùng lúc — "Format Cells" của Excel trên vùng
 * đang chọn.
 *
 * Ô nhập nhận style trên field, ô chữ/ô trống nhận style ngay trên ô; một lần
 * gọi sinh **một** snapshot mới nên undo/redo ở tầng cha vẫn là một bước.
 * Ô ngoài biên bị bỏ qua thay vì làm hỏng cả thao tác.
 *
 * @param {{fields: object[], layout: object|null}} structure
 * @param {string} tableId
 * @param {Array<{rowId: string, columnIndex: number}>} cells
 * @param {object} patch
 */
export function setCellsStyle(structure, tableId, cells, patch) {
  if (!Array.isArray(cells) || cells.length === 0) return structure
  return structureOf(structure, ({ tables, fields }) => {
    let changed = false
    for (const cell of cells) {
      if (applyStylePatch(tables, fields, tableId, cell.rowId, cell.columnIndex, patch)) {
        changed = true
      }
    }
    return changed ? { tables, fields } : null
  })
}

/**
 * Xoá **nội dung** của nhiều ô, giữ định dạng — đúng phím Delete của Excel:
 * tô vàng một vùng rồi xoá thì nền vàng còn, chữ mất.
 *
 * Ô nhập (field) bị xoá `placeholder` chứ không bị xoá field: bệnh nhân vẫn
 * phải có ô để trả lời. Ô chữ in sẵn mất `text`. Ô trống không đổi.
 *
 * @param {{fields: object[], layout: object|null}} structure
 * @param {string} tableId
 * @param {Array<{rowId: string, columnIndex: number}>} cells
 */
export function clearCellsContent(structure, tableId, cells) {
  if (!Array.isArray(cells) || cells.length === 0) return structure
  return structureOf(structure, ({ tables, fields }) => {
    let changed = false
    for (const { rowId, columnIndex } of cells) {
      if (clearCellContent(tables, fields, tableId, rowId, columnIndex)) changed = true
    }
    return changed ? { tables, fields } : null
  })
}

/** Xoá định dạng của nhiều ô, giữ nội dung — "Xoá định dạng" của Excel. */
export function clearCellsStyle(structure, tableId, cells) {
  if (!Array.isArray(cells) || cells.length === 0) return structure
  return structureOf(structure, ({ tables, fields }) => {
    let changed = false
    for (const { rowId, columnIndex } of cells) {
      if (clearCellStyle(tables, fields, tableId, rowId, columnIndex)) changed = true
    }
    return changed ? { tables, fields } : null
  })
}

/**
 * Đọc chữ + định dạng của một vùng ô để dán sang chỗ khác.
 *
 * Trả về ma trận theo **toạ độ tương đối** so với ô đầu vùng, để caller dán
 * nguyên khối vào ô đích mà không cần biết id dòng nguồn.
 *
 * @returns {Array<Array<{ text: string, style: object|null }>>}
 */
export function readCellBlock(structure, tableId, cells) {
  const fieldById = new Map((structure.fields ?? []).map((field) => [field.id, field]))
  const table = normalizeTablesOf(structure).find((item) => item.id === tableId)
  if (!table) return []
  const rowIndexById = new Map(table.rows.map((row, index) => [row.id, index]))
  const columnStart = Math.min(...cells.map((cell) => cell.columnIndex))
  const rowStart = Math.min(...cells.map((cell) => rowIndexById.get(cell.rowId) ?? 0))
  const block = []
  for (const cell of cells) {
    const rowOffset = (rowIndexById.get(cell.rowId) ?? 0) - rowStart
    const columnOffset = cell.columnIndex - columnStart
    block[rowOffset] ??= []
    block[rowOffset][columnOffset] = readCellValue(table, fieldById, cell.rowId, cell.columnIndex)
  }
  return block
}

/**
 * Ghi một khối ô vào ô đích, **đè** nội dung và định dạng đang có — dán kiểu
 * Excel. Ô ngoài biên bị bỏ qua, nên dán khối to hơn bảng không làm hỏng layout.
 *
 * @param {{fields: object[], layout: object|null}} structure
 * @param {string} tableId
 * @param {string} targetRowId
 * @param {number} targetColumnIndex
 * @param {Array<Array<{ text: string, style: object|null }>>} block
 */
export function writeCellBlock(structure, tableId, targetRowId, targetColumnIndex, block) {
  if (!Array.isArray(block) || block.length === 0) return structure
  return structureOf(structure, ({ tables, fields }) => {
    const table = findTable(tables, tableId)
    const rowIndex = table?.rows.findIndex((row) => row.id === targetRowId) ?? -1
    if (!table || rowIndex < 0) return null
    let changed = false
    block.forEach((line, rowOffset) => {
      const row = table.rows[rowIndex + rowOffset]
      if (!row || !Array.isArray(line)) return
      line.forEach((value, columnOffset) => {
        if (!value) return
        const columnIndex = targetColumnIndex + columnOffset
        // Ô ngoài biên bị bỏ qua: dán khối rộng hơn bảng không nới rộng bảng.
        if (columnIndex < 0 || columnIndex >= table.columns.length) return
        if (writeCellValue(fields, row, columnIndex, value)) changed = true
      })
    })
    return changed ? { tables, fields } : null
  })
}

/**
 * Di chuyển (hoặc sao chép) một vùng ô đè lên ô đích — kéo-thả kiểu Excel.
 *
 * Khối được đọc theo toạ độ tương đối của vùng nguồn rồi ghi vào ô đích; chế
 * độ **di chuyển** xoá nội dung nguồn sau khi ghi (giữ định dạng nguồn như
 * Excel: kéo ô đi thì ô cũ mất chữ, còn nền màu vẫn ở lại).
 *
 * @param {{fields: object[], layout: object|null}} structure
 * @param {string} tableId
 * @param {Array<{rowId: string, columnIndex: number}>} source
 * @param {string} targetRowId
 * @param {number} targetColumnIndex
 * @param {{copy?: boolean}} [options]
 */
export function moveCells(
  structure,
  tableId,
  source,
  targetRowId,
  targetColumnIndex,
  options = {},
) {
  if (!Array.isArray(source) || source.length === 0) return structure
  const block = readCellBlock(structure, tableId, source)
  if (!block.length) return structure
  const written = writeCellBlock(structure, tableId, targetRowId, targetColumnIndex, block)
  if (options.copy) return written
  return clearCellsContent(written, tableId, source)
}

/** Đặt bề rộng cố định cho một cột. */ export function setTableColumnWidth(
  structure,
  tableId,
  columnId,
  width,
) {
  return structureOf(structure, ({ tables, fields }) => {
    const column = findTable(tables, tableId)?.columns.find((item) => item.id === columnId)
    if (!column) return null
    const next = clampDimension(width, MIN_TABLE_COLUMN_WIDTH, MAX_TABLE_COLUMN_WIDTH)
    if (next == null) {
      if (column.width == null) return null
      delete column.width
      return { tables, fields }
    }
    if (column.width === next) return null
    column.width = next
    return { tables, fields }
  })
}

/** Đặt chiều cao cố định cho một dòng. */
export function setTableRowHeight(structure, tableId, rowId, height) {
  return structureOf(structure, ({ tables, fields }) => {
    const row = findTable(tables, tableId)?.rows.find((item) => item.id === rowId)
    if (!row) return null
    const next = clampDimension(height, MIN_TABLE_ROW_HEIGHT, MAX_TABLE_ROW_HEIGHT)
    if (next == null) {
      if (row.height == null) return null
      delete row.height
      return { tables, fields }
    }
    if (row.height === next) return null
    row.height = next
    return { tables, fields }
  })
}

/** Kẹp kích thước về biên cho phép; `null` khi giá trị không phải số. */
function clampDimension(value, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return Math.min(max, Math.max(min, Math.round(value)))
}

/** Bảng của snapshot đã chuẩn hoá — đọc khối ô không cần `tables` bản sao. */
function normalizeTablesOf(structure) {
  if (Array.isArray(structure.layout?.tables)) return structure.layout.tables
  return []
}

/** Nội dung hiển thị của ô: `placeholder` của field, hoặc chữ in sẵn. */
function readCellValue(table, fieldById, rowId, columnIndex) {
  const row = table.rows.find((item) => item.id === rowId)
  const cell = row?.cells?.[columnIndex] ?? null
  const fieldId = cellFieldId(cell)
  if (fieldId) {
    const field = fieldById.get(fieldId)
    return {
      text: typeof field?.placeholder === 'string' ? field.placeholder : '',
      style: normalizeCellStyle(field?.style),
    }
  }
  return { text: cellText(cell) ?? '', style: normalizeCellStyle(cell?.style) }
}

/** Ghi đè nội dung + định dạng của một ô (dán). Trả `true` khi có thay đổi. */
function writeCellValue(fields, row, columnIndex, value) {
  const before = row.cells[columnIndex] ?? null
  const text = typeof value.text === 'string' ? value.text.slice(0, 500) : ''
  const style = normalizeCellStyle(value.style)
  const fieldId = cellFieldId(before)
  if (fieldId) {
    const field = fields.find((item) => item.id === fieldId)
    if (!field) return false
    // Ô nhập giữ nguyên field để bệnh nhân vẫn trả lời được; chỉ nội dung và
    // định dạng đổi theo khối được dán.
    if (text.trim()) field.placeholder = text
    else delete field.placeholder
    if (style) field.style = style
    else delete field.style
    return true
  }
  if (style && text.trim()) row.cells[columnIndex] = { text, style }
  else if (style) row.cells[columnIndex] = { text: '', style }
  else if (text.trim()) row.cells[columnIndex] = { text }
  else row.cells[columnIndex] = null
  return true
}

/** Áp một mẩu style lên một ô (dùng chung cho ô đơn và vùng chọn). */
function applyStylePatch(tables, fields, tableId, rowId, columnIndex, patch) {
  const found = locateCell(tables, tableId, rowId, columnIndex)
  if (!found) return false
  const { row } = found
  const current = row.cells[columnIndex] ?? null
  const fieldId = cellFieldId(current)
  if (fieldId) {
    const field = fields.find((item) => item.id === fieldId)
    if (!field) return false
    const style = mergeCellStyle(field.style, patch)
    if (style) field.style = style
    else delete field.style
    return true
  }
  const text = cellText(current) ?? ''
  const style = mergeCellStyle(current?.style, patch)
  if (style && text) row.cells[columnIndex] = { text, style }
  else if (style) row.cells[columnIndex] = { text: '', style }
  else if (text) row.cells[columnIndex] = { text }
  else row.cells[columnIndex] = null
  return true
}

/** Xoá chữ của một ô, giữ định dạng. */
function clearCellContent(tables, fields, tableId, rowId, columnIndex) {
  const found = locateCell(tables, tableId, rowId, columnIndex)
  if (!found) return false
  const { row } = found
  const current = row.cells[columnIndex] ?? null
  const fieldId = cellFieldId(current)
  if (fieldId) {
    const field = fields.find((item) => item.id === fieldId)
    if (!field || field.placeholder === undefined) return false
    delete field.placeholder
    return true
  }
  if (!current || typeof current !== 'object') return false
  const style = current.style
  row.cells[columnIndex] = style ? { text: '', style } : null
  return true
}

/** Xoá định dạng của một ô, giữ chữ. */
function clearCellStyle(tables, fields, tableId, rowId, columnIndex) {
  const found = locateCell(tables, tableId, rowId, columnIndex)
  if (!found) return false
  const { row } = found
  const current = row.cells[columnIndex] ?? null
  const fieldId = cellFieldId(current)
  if (fieldId) {
    const field = fields.find((item) => item.id === fieldId)
    if (!field || field.style === undefined) return false
    delete field.style
    return true
  }
  if (!current || typeof current !== 'object' || current.style === undefined) return false
  const text = cellText(current) ?? ''
  row.cells[columnIndex] = text ? { text } : null
  return true
}
