/**
 * @file Worksheet có cấu trúc — domain dùng chung cho FE.
 *
 * ## Vì sao cần module riêng
 *
 * Bài tập CBT không chỉ là "nộp tệp". Nhiều bài là **bảng điền** (Thought
 * Record 7 cột, ABC, SOLVED…) — bệnh nhân điền từng ô theo schema của
 * giáo trình, tham vấn viên xem lại. Module này giữ:
 *
 * 0. `withoutBookPages` được áp lên tiêu đề/mô tả/nguồn khi dựng snapshot:
 *    số trang in của sách không có nghĩa với người dùng, và snapshot cũ lưu
 *    trong DB vẫn có thể còn số trang.
 * 1. `buildWorksheetSnapshot(handout)` — dựng ảnh chụp (snapshot) của
 *    worksheet được chọn, mang theo **provenance**: `handoutId` + `source` +
 *    `catalogVersion`.
 * 2. `worksheetRowsFromAnswers(snapshot, answers)` — đổi state của form thành
 *    dòng trả lời để gửi BE.
 * 3. `missingRequiredFields(snapshot, answers)` — biểu thức trạng thái nút
 *    "Nộp bài tập".
 *
 * ## Provenance: snapshot thay vì khớp theo tiêu đề
 *
 * Bài giao phải truy được về đúng worksheet. Khớp theo `title` là giòn —
 * hai worksheet trùng tên, hoặc tham vấn viên sửa catalog giữa lúc → bài nộp
 * rơi vào schema khác. Vì vậy bài giao lưu kèm snapshot, và BE validate bài
 * nộp theo đúng snapshot đó.
 */

import { withoutBookPages } from './bookDisplay'

/**
 * @typedef {object} WorksheetField
 * @property {string} id
 * @property {string} label
 * @property {'text'|'textarea'|'number'|'select'|'radio'|'checkbox'|'multiselect'} type
 * @property {boolean} [required]
 * @property {string[]} [options]
 * @property {string} [placeholder]
 * @property {number} [min]
 * @property {number} [max]
 */

/**
 * @typedef {object} WorksheetSnapshot
 * @property {string} handoutId
 * @property {string} title
 * @property {string|null} [category]
 * @property {string|null} [duration]
 * @property {string|null} [source]
 * @property {string|null} [description]
 * @property {number} [catalogVersion]
 * @property {{type: 'table', columns: Array<{id: string, label: string}>, rows?: Array<{id: string, label: string}>}} [layout]
 * @property {WorksheetField[]} fields
 */

/**
 * @typedef {object} WorksheetRow
 * @property {string} fieldId
 * @property {string} value
 */

/**
 * Loại ô mà form hỗ trợ render.
 *
 * `object` / `table` (loại chỉ có trong seed cũ của giáo trình) không dùng
 * được trong form phẳng nên bị bỏ qua — ô thiếu thì bệnh nhân vẫn nộp
 * được phần còn lại, tham vấn viên bổ sung khi chấm.
 */
const RENDERABLE_TYPES = new Set([
  'text',
  'textarea',
  'number',
  'select',
  'radio',
  'checkbox',
  'multiselect',
])

/**
 * Chuẩn hoá 1 field của handout về dạng field của worksheet.
 *
 * Seed dùng `key` (không phải `id`) — cả hai đều được chấp nhận.
 *
 * @param {object} raw
 * @returns {WorksheetField|null}
 */
function normalizeField(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = typeof raw.id === 'string' && raw.id ? raw.id : raw.key
  if (typeof id !== 'string' || !id) return null
  if (typeof raw.label !== 'string' || !raw.label) return null
  if (!RENDERABLE_TYPES.has(raw.type)) return null
  const options = Array.isArray(raw.options)
    ? raw.options
        .map((option) => (typeof option === 'string' ? option : (option?.item ?? String(option))))
        .filter((option) => typeof option === 'string')
    : undefined
  return {
    id,
    label: raw.label,
    type: raw.type,
    required: raw.required === true,
    options: options?.length ? options : undefined,
    placeholder: typeof raw.placeholder === 'string' ? raw.placeholder : undefined,
    min: typeof raw.min === 'number' ? raw.min : undefined,
    max: typeof raw.max === 'number' ? raw.max : undefined,
    style: raw.style && typeof raw.style === 'object' ? raw.style : undefined,
  }
}

/**
 * Đọc mảng field của handout.
 *
 * Catalog lưu `fields` ở cột `ntext` nên `GET /handouts` trả về **chuỗi
 * JSON**, còn fixture nội bộ dùng mảng thật. Chấp nhận cả hai; dữ liệu hỏng
 * trả về mảng rỗng thay vì ném lỗi làm hỏng cả composer.
 *
 * @param {unknown} raw
 * @returns {unknown[]}
 */
function readFields(raw) {
  if (Array.isArray(raw)) return raw
  if (typeof raw !== 'string' || !raw.trim()) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function cloneWorksheetLayout(layout) {
  if (!layout || typeof layout !== 'object' || layout.type !== 'table') return null
  /**
   * Ô của bảng: id field (chuỗi), `null` (ô trống) hoặc `{ text, style? }`
   * (chữ in sẵn của sách, có thể có định dạng). Chỉ giữ đúng các dạng này —
   * dữ liệu lạ thành `null`.
   */
  const cloneCell = (cell) => {
    if (typeof cell === 'string' && cell) return cell
    if (cell && typeof cell === 'object' && typeof cell.text === 'string') {
      const style = cell.style && typeof cell.style === 'object' ? { ...cell.style } : null
      if (cell.text.trim() === '' && !style) return null
      return style ? { text: cell.text, style } : { text: cell.text }
    }
    return null
  }
  const cloneTable = (table, index) => {
    if (!table || !Array.isArray(table.columns) || !table.columns.length) return null
    const columns = table.columns.map(({ id, label, width }) => ({
      id,
      label,
      ...(typeof width === 'number' ? { width } : {}),
    }))
    const rows = (Array.isArray(table.rows) ? table.rows : []).map((row, rowIndex) => ({
      id: row?.id || `row-${rowIndex + 1}`,
      label: row?.label || '',
      ...(typeof row?.height === 'number' ? { height: row.height } : {}),
      cells: Array.isArray(row?.cells)
        ? row.cells.map(cloneCell)
        : columns.map((column) => (rowIndex === 0 ? column.id : null)),
    }))
    return {
      id: table.id || `table-${index + 1}`,
      title: typeof table.title === 'string' ? table.title : '',
      columns,
      rows,
    }
  }
  if (Array.isArray(layout.tables) && layout.tables.length) {
    const tables = layout.tables.map(cloneTable).filter(Boolean)
    return tables.length ? { type: 'table', tables } : null
  }
  const table = cloneTable(
    { id: 'table-1', title: layout.title, columns: layout.columns, rows: layout.rows },
    0,
  )
  return table ? { type: 'table', tables: [table] } : null
}

/**
 * Dựng snapshot từ một handout trong catalog.
 *
 * @param {object} handout
 * @returns {WorksheetSnapshot|null} `null` khi handout không có ô nào dùng được.
 */
export function buildWorksheetSnapshot(handout) {
  if (!handout?.id || !handout?.title) return null
  const fields = readFields(handout.fields).map(normalizeField).filter(Boolean)
  if (!fields.length) return null
  const layout = cloneWorksheetLayout(handout.layout)
  return {
    handoutId: handout.id,
    title: withoutBookPages(handout.title),
    category: handout.category ?? null,
    duration: handout.duration ?? null,
    source: handout.source ? withoutBookPages(handout.source) : null,
    description: handout.description ? withoutBookPages(handout.description) : null,
    catalogVersion: typeof handout.version === 'number' ? handout.version : undefined,
    layout: layout && {
      ...layout,
      // Snapshot cũ trong DB có thể còn số trang in ở tiêu đề bảng — dọn khi đọc.
      tables: layout.tables.map((table) => ({ ...table, title: withoutBookPages(table.title) })),
    },
    fields,
  }
}

/**
 * Đổi state của form thành danh sách dòng trả lời để gửi BE.
 *
 * Chỉ gửi ô **có giá trị** — ô để trống không cần gửi, BE báo lỗi "thiếu
 * trả lời" cho ô bắt buộc theo snapshot.
 *
 * @param {WorksheetSnapshot|null} snapshot
 * @param {Record<string, string>} answers
 * @returns {WorksheetRow[]}
 */
export function worksheetRowsFromAnswers(snapshot, answers) {
  if (!snapshot) return []
  const rows = []
  for (const field of snapshot.fields) {
    const value = answers?.[field.id]
    if (typeof value === 'string' && value.trim() !== '') {
      rows.push({ fieldId: field.id, value })
    }
  }
  return rows
}

/**
 * Danh sách ô bắt buộc còn thiếu — dùng để bật/tắt nút "Nộp bài tập".
 *
 * @param {WorksheetSnapshot|null} snapshot
 * @param {Record<string, string>} answers
 * @returns {string[]} nhãn của các ô còn thiếu.
 */
export function missingRequiredFields(snapshot, answers) {
  if (!snapshot) return []
  return snapshot.fields
    .filter((field) => field.required)
    .filter((field) => {
      const value = answers?.[field.id]
      return typeof value !== 'string' || value.trim() === ''
    })
    .map((field) => field.label)
}

/**
 * Ô của worksheet đã trả lời — dùng để hiển thị lại bài nộp đã nộp.
 *
 * Không cần snapshot: `fieldId` trong dòng nộp đã là khoá của ô.
 *
 * @param {WorksheetSnapshot|null} snapshot
 * @param {WorksheetRow[]} rows
 * @returns {Record<string, string>}
 */
export function answersFromWorksheetRows(snapshot, rows) {
  /** @type {Record<string, string>} */
  const answers = {}
  if (!Array.isArray(rows)) return answers
  for (const row of rows) {
    if (row && typeof row.fieldId === 'string' && typeof row.value === 'string') {
      answers[row.fieldId] = row.value
    }
  }
  return answers
}
