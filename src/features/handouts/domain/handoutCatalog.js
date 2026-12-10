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
export function normalizeCatalogHandout(handout) {
  if (!handout || typeof handout !== 'object') return handout
  const parsed = parseFieldsPayload(handout.fields)
  return {
    ...handout,
    fields: parsed.fields,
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
      rows: Array.isArray(table?.rows) ? table.rows : [],
    }))
  }
  if (Array.isArray(layout.columns)) {
    return [
      {
        id: 'table-1',
        title: typeof layout.title === 'string' ? layout.title : '',
        columns: layout.columns,
        rows: Array.isArray(layout.rows) ? layout.rows : [],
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
    columns: table.columns.map(({ id, label }) => ({ id, label })),
    ...(table.rows.length
      ? { rows: table.rows.map(({ id, label }) => ({ id, label })) }
      : {}),
  }
}
