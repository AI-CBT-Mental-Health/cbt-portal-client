import { STATIC_HANDOUTS } from '../data/staticHandouts'

/**
 * @file Normalise handout catalog rows returned by `GET /handout-catalog`.
 *
 * The API stores `fields` in an `ntext` column. Two encodings exist:
 *  - legacy: a plain JSON array `[{ id, label, type }]`
 *  - envelope: `{ fields: [...], layout: { type: 'table', ... } }`
 *
 * `HandoutCatalogService` already parses the envelope server-side and returns
 * `fields` + `layout` as separate columns, but older rows, cached payloads or
 * a direct database read can still hand the raw envelope to the client. The
 * normaliser accepts both so a handout never loses its table layout.
 */

/**
 * Parse the `fields` column without throwing on corrupt data.
 *
 * @param {unknown} raw
 * @returns {{ fields: unknown[], layout: object|null }}
 */
export function parseFieldsPayload(raw) {
  if (Array.isArray(raw)) return { fields: raw, layout: null }
  if (typeof raw === 'string') {
    if (!raw.trim()) return { fields: [], layout: null }
    try {
      return parseFieldsPayload(JSON.parse(raw))
    } catch {
      return { fields: [], layout: null }
    }
  }
  if (raw && typeof raw === 'object') {
    if ('fields' in raw || 'layout' in raw) {
      return {
        fields: Array.isArray(raw.fields) ? raw.fields : [],
        layout: raw.layout ?? null,
      }
    }
  }
  return { fields: [], layout: null }
}

/**
 * Keep every catalog column (source, scope, version, …) but make `fields` an
 * array and make sure `layout` survives when it only exists in the envelope.
 *
 * An explicit top-level `layout` wins over the envelope copy because the
 * server splits the envelope into two columns.
 *
 * @param {object|null|undefined} handout
 * @returns {object|null|undefined}
 */
/**
 * Chuẩn hoá 1 field thô từ catalog/seed cũ về `{ id, label, type, ... }`.
 *
 * Dữ liệu seed cũ dùng `key` thay vì `id` và có thể là chuỗi trần — cả hai
 * đều phải thành field có `id` ổn định, nếu không preview mất ô nhập.
 */
export function normalizeCatalogField(raw, index = 0) {
  if (typeof raw === 'string' && raw.trim()) {
    return { id: `field-${index + 1}`, label: raw.trim(), type: 'textarea' }
  }
  if (!raw || typeof raw !== 'object') return raw
  const id = raw.id || raw.key
  if (typeof id !== 'string' || !id) return raw
  return { ...raw, id }
}

/** Field ids that table cells point to (per-cell fields of multi-row tables). */
export function tableCellFieldIds(table) {
  return (table?.rows || []).flatMap((row) =>
    Array.isArray(row?.cells) ? row.cells.filter((cell) => typeof cell === 'string' && cell) : [],
  )
}

/** Mọi field id một bảng sở hữu: id cột (dữ liệu cũ) + field trong từng ô. */
export function tableFieldIds(table) {
  return new Set([
    ...(table?.columns || []).map((column) => column?.id).filter(Boolean),
    ...tableCellFieldIds(table),
  ])
}

export function assignmentHandouts(items = []) {
  const personal = items.map(normalizeCatalogHandout).filter((item) => {
    if (item?.scope !== 'personal' || STATIC_HANDOUTS.some((source) => source.id === item.id))
      return false
    const fields = new Set((item.fields || []).map((field) => field?.id).filter(Boolean))
    const tables = layoutTables(item.layout)
    return (
      tables.length > 0 &&
      tables.every((table) => {
        const cells = table.rows.length
          ? tableCellFieldIds(table)
          : table.columns.map((column) => column.id)
        return table.columns.length > 0 && cells.length > 0 && cells.every((id) => fields.has(id))
      })
    )
  })
  return [...STATIC_HANDOUTS, ...personal]
}

export function normalizeCatalogHandout(handout) {
  if (!handout || typeof handout !== 'object') return handout
  const parsed = parseFieldsPayload(handout.fields)
  return {
    ...handout,
    fields: parsed.fields.map((field, index) => normalizeCatalogField(field, index)),
    layout: handout.layout ?? parsed.layout ?? null,
  }
}

/**
 * Read a table layout in either shape and return a list of tables.
 *
 * Legacy `{ type: 'table', columns, rows }` becomes a single table; the modern
 * `{ type: 'table', tables: [...] }` is returned as-is.
 *
 * @param {object|null|undefined} layout
 * @returns {Array<{ id: string, title: string, columns: object[], rows: object[] }>}
 */
export function layoutTables(layout) {
  if (!layout || layout.type !== 'table') return []
  if (Array.isArray(layout.tables)) {
    return layout.tables.map((table, index) => ({
      id: table?.id || `table-${index + 1}`,
      title: table?.title || '',
      columns: Array.isArray(table?.columns) ? table.columns : [],
      rows: (Array.isArray(table?.rows) ? table.rows : []).map((row, rowIndex) => ({
        id: row?.id || `row-${rowIndex + 1}`,
        label: row?.label || '',
        // Giữ `cells` — đây là nơi field của từng ô (bảng nhiều dòng) nằm.
        // Thiếu `cells` (dữ liệu cũ): dòng đầu dùng field của cột, dòng sau trống.
        cells: Array.isArray(row?.cells)
          ? row.cells
          : (table.columns || []).map((column) => (rowIndex === 0 ? column?.id : null)),
      })),
    }))
  }
  if (Array.isArray(layout.columns)) {
    return [
      {
        id: 'table-1',
        title: typeof layout.title === 'string' ? layout.title : '',
        columns: layout.columns,
        rows: (Array.isArray(layout.rows) ? layout.rows : []).map((row, rowIndex) => ({
          id: row?.id || `row-${rowIndex + 1}`,
          label: row?.label || '',
          cells: Array.isArray(row?.cells)
            ? row.cells
            : layout.columns.map((column) => (rowIndex === 0 ? column?.id : null)),
        })),
      },
    ]
  }
  return []
}

/**
 * Convert any supported layout to the legacy shape understood by
 * `WorksheetForm` (`{ type: 'table', columns, rows }`).
 *
 * Only the first table is expressible in the legacy shape; callers that need
 * every table should render one form per `layoutTables()` entry.
 *
 * @param {object|null|undefined} layout
 * @returns {{ type: 'table', columns: object[], rows?: object[] }|null}
 */
export function toWorksheetLayout(layout) {
  const [table] = layoutTables(layout)
  if (!table || table.columns.length === 0) return null
  return {
    type: 'table',
    tables: [
      {
        id: table.id,
        title: table.title,
        columns: table.columns.map(({ id, label }) => ({ id, label })),
        rows: table.rows.map(({ id, label, cells }) => ({ id, label, cells })),
      },
    ],
  }
}
