import { describe, expect, it } from 'vitest'

import {
  layoutTables,
  normalizeCatalogHandout,
  parseFieldsPayload,
  toWorksheetLayout,
} from './handoutCatalog'

const ENVELOPE = {
  fields: [
    { id: 'situation', label: 'Tình huống', type: 'textarea' },
    { id: 'thought', label: 'Suy nghĩ', type: 'textarea' },
  ],
  layout: {
    type: 'table',
    tables: [
      {
        id: 'table-1',
        title: 'Bản ghi suy nghĩ',
        columns: [
          { id: 'situation', label: 'Tình huống' },
          { id: 'thought', label: 'Suy nghĩ' },
        ],
        rows: [{ id: 'row-1', label: 'Dòng 1', cells: ['situation', 'thought'] }],
      },
    ],
  },
}

describe('parseFieldsPayload', () => {
  it('reads the legacy plain array', () => {
    const parsed = parseFieldsPayload([{ id: 'a', label: 'A' }])
    expect(parsed.fields).toHaveLength(1)
    expect(parsed.layout).toBeNull()
  })

  it('reads the { fields, layout } envelope from a JSON string', () => {
    const parsed = parseFieldsPayload(JSON.stringify(ENVELOPE))
    expect(parsed.fields.map((field) => field.id)).toEqual(['situation', 'thought'])
    expect(parsed.layout.tables[0].columns[0].id).toBe('situation')
  })

  it('returns empty fields instead of throwing on corrupt data', () => {
    expect(parseFieldsPayload('not json')).toEqual({ fields: [], layout: null })
    expect(parseFieldsPayload('')).toEqual({ fields: [], layout: null })
    expect(parseFieldsPayload(null)).toEqual({ fields: [], layout: null })
    expect(parseFieldsPayload({ fields: 'x' })).toEqual({ fields: [], layout: null })
  })
})

describe('normalizeCatalogHandout', () => {
  it('preserves catalog metadata while unpacking the envelope', () => {
    const handout = {
      id: 'h1',
      title: 'Bản ghi suy nghĩ',
      category: 'cognitive',
      source: 'VA MIRECC',
      scope: 'global',
      version: 3,
      fields: JSON.stringify(ENVELOPE),
    }
    const normalized = normalizeCatalogHandout(handout)
    expect(normalized).toMatchObject({
      id: 'h1',
      category: 'cognitive',
      source: 'VA MIRECC',
      scope: 'global',
      version: 3,
    })
    expect(normalized.fields).toHaveLength(2)
    expect(normalized.layout.tables).toHaveLength(1)
  })

  it('keeps the top-level layout returned by the API', () => {
    const layout = { type: 'table', tables: [] }
    const normalized = normalizeCatalogHandout({ id: 'h', fields: [], layout })
    expect(normalized.layout).toBe(layout)
  })

  it('falls back to the envelope layout when the column is missing', () => {
    const normalized = normalizeCatalogHandout({ id: 'h', fields: ENVELOPE })
    expect(normalized.layout).toEqual(ENVELOPE.layout)
  })

  it('defaults layout to null so callers can rely on the key', () => {
    expect(normalizeCatalogHandout({ id: 'h', fields: [] }).layout).toBeNull()
  })

  it('passes through null/undefined untouched', () => {
    expect(normalizeCatalogHandout(null)).toBeNull()
    expect(normalizeCatalogHandout(undefined)).toBeUndefined()
  })
})

describe('layoutTables / toWorksheetLayout', () => {
  it('normalises the legacy columns/rows layout into one table', () => {
    const tables = layoutTables({
      type: 'table',
      columns: [{ id: 'a', label: 'A' }],
      rows: [{ id: 'r1', label: 'R1' }],
    })
    expect(tables).toHaveLength(1)
    expect(tables[0].columns).toEqual([{ id: 'a', label: 'A' }])
  })

  it('returns every table of the modern layout', () => {
    expect(layoutTables(ENVELOPE.layout)).toHaveLength(1)
    expect(layoutTables({ type: 'table', tables: [ENVELOPE.layout.tables[0], { ...ENVELOPE.layout.tables[0], id: 'table-2' }] })).toHaveLength(2)
  })

  it('returns no tables for a missing or non-table layout', () => {
    expect(layoutTables(null)).toEqual([])
    expect(layoutTables({ type: 'free' })).toEqual([])
  })

  it('converts the modern layout to the legacy shape for WorksheetForm', () => {
    expect(toWorksheetLayout(ENVELOPE.layout)).toEqual({
      type: 'table',
      columns: [
        { id: 'situation', label: 'Tình huống' },
        { id: 'thought', label: 'Suy nghĩ' },
      ],
      rows: [{ id: 'row-1', label: 'Dòng 1' }],
    })
  })

  it('returns null when there is nothing to render', () => {
    expect(toWorksheetLayout(null)).toBeNull()
    expect(toWorksheetLayout({ type: 'table', tables: [] })).toBeNull()
  })
})
