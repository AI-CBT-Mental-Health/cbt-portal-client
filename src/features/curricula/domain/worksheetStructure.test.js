import { describe, expect, it } from 'vitest'

import { cellFieldId, cellText } from './worksheetCell'
import {
  MAX_TABLE_COLUMNS,
  addTableColumn,
  addTableRow,
  isInputTable,
  removeTableColumn,
  removeTableRow,
  renameTableColumn,
  setCellContent,
  setCellStyle,
} from './worksheetStructure'

/**
 * Cấu trúc bảng worksheet — mọi phép sửa phải giữ bất biến: mỗi ô nhập là một
 * field có thật trong `fields`, không sửa tại chỗ, và ô chữ in sẵn của sách
 * không bị biến thành ô nhập.
 */

const FIELDS = [
  { id: 'situation', label: 'Tình huống', type: 'textarea', required: true },
  { id: 'thought', label: 'Suy nghĩ', type: 'textarea', required: false },
  { id: 'outside', label: 'Hành vi', type: 'textarea', required: false },
]

const STRUCTURE = {
  fields: FIELDS,
  layout: {
    type: 'table',
    tables: [
      {
        id: 'record',
        title: 'Bản ghi suy nghĩ',
        columns: [
          { id: 'record-col-1', label: '(1) Tình huống' },
          { id: 'record-col-2', label: '(2) Suy nghĩ' },
        ],
        rows: [{ id: 'record-row-1', label: '', cells: ['situation', 'thought'] }],
      },
      {
        id: 'moods',
        title: 'Danh sách tâm trạng',
        columns: [
          { id: 'moods-col-1', label: '' },
          { id: 'moods-col-2', label: '' },
        ],
        rows: [{ id: 'moods-row-1', label: '', cells: [{ text: 'Vui (Happy)' }, null] }],
      },
    ],
  },
}

const table = (structure, id) => structure.layout.tables.find((item) => item.id === id)
const fieldIds = (structure) => structure.fields.map((field) => field.id)

describe('worksheetStructure — thêm dòng', () => {
  it('adds a row whose input cells point to new fields with matching labels', () => {
    const next = addTableRow(STRUCTURE, 'record')

    const rows = table(next, 'record').rows
    expect(rows).toHaveLength(2)
    const cells = rows[1].cells
    expect(cells).toHaveLength(2)
    for (const cell of cells) {
      expect(typeof cell).toBe('string')
      expect(fieldIds(next)).toContain(cell)
    }
    const added = next.fields.filter((field) => !fieldIds(STRUCTURE).includes(field.id))
    expect(added).toHaveLength(2)
    expect(added[0].label).toBe('(1) Tình huống — Dòng 2')
    expect(added[0].required).toBe(false)
  })

  it('gives a new row the same cell kinds as the rows above it', () => {
    const score = {
      fields: [
        {
          id: 'event1',
          label: '1. Sự kiện',
          type: 'textarea',
          placeholder: '1. Sự kiện',
          required: true,
        },
        {
          id: 'mood1',
          label: 'Tâm trạng sự kiện 1 (0–100)',
          type: 'number',
          min: 0,
          max: 100,
          required: true,
        },
      ],
      layout: {
        type: 'table',
        tables: [
          {
            id: 'events',
            title: 'Đánh giá tâm trạng',
            columns: [
              { id: 'events-col-1', label: 'Sự kiện' },
              { id: 'events-col-2', label: 'Tâm trạng (0–100)' },
            ],
            rows: [{ id: 'events-row-1', label: '', cells: ['event1', 'mood1'] }],
          },
        ],
      },
    }

    const next = addTableRow(score, 'events')
    const cells = table(next, 'events').rows[1].cells
    const [event, mood] = cells.map((cell) => next.fields.find((field) => field.id === cell))

    expect(mood.type).toBe('number')
    expect(mood.min).toBe(0)
    expect(mood.max).toBe(100)
    expect(event.type).toBe('textarea')
    // Chữ gợi ý của sách gắn với dòng gốc, không nhân bản sang dòng mới.
    expect(event.placeholder).toBeUndefined()
  })

  it('does not invent input cells for a printed-text table', () => {
    const next = addTableRow(STRUCTURE, 'moods')
    const rows = table(next, 'moods').rows
    expect(rows).toHaveLength(2)
    expect(rows[1].cells).toEqual([null, null])
    expect(fieldIds(next)).toEqual(fieldIds(STRUCTURE))
  })

  it('leaves the original structure untouched', () => {
    addTableRow(STRUCTURE, 'record')
    expect(table(STRUCTURE, 'record').rows).toHaveLength(1)
    expect(STRUCTURE.fields).toHaveLength(3)
  })

  it('keeps workspace fields that do not belong to any table', () => {
    const next = addTableRow(STRUCTURE, 'record')
    expect(next.fields.find((field) => field.id === 'outside')).toBeDefined()
  })

  it('refuses to exceed the backend row cap', () => {
    const full = {
      ...STRUCTURE,
      layout: {
        type: 'table',
        tables: [
          {
            ...table(STRUCTURE, 'record'),
            rows: Array.from({ length: 100 }, (_, index) => ({
              id: `row-${index + 1}`,
              label: '',
              cells: ['situation', 'thought'],
            })),
          },
        ],
      },
    }
    expect(addTableRow(full, 'record')).toBe(full)
  })
})

describe('worksheetStructure — xoá dòng', () => {
  it('removes the row and drops the fields that only that row used', () => {
    const twoRows = addTableRow(STRUCTURE, 'record')
    const secondRow = table(twoRows, 'record').rows[1]
    const dropped = secondRow.cells.filter((cell) => typeof cell === 'string')

    const next = removeTableRow(twoRows, 'record', secondRow.id)
    expect(table(next, 'record').rows).toHaveLength(1)
    for (const id of dropped) expect(fieldIds(next)).not.toContain(id)
    // Field của dòng còn lại vẫn được giữ.
    expect(fieldIds(next)).toContain('situation')
    expect(fieldIds(next)).toContain('outside')
  })

  it('keeps the last row of a table', () => {
    const next = removeTableRow(STRUCTURE, 'record', 'record-row-1')
    expect(table(next, 'record').rows).toHaveLength(1)
    expect(next).toBe(STRUCTURE)
  })
})

describe('worksheetStructure — cột', () => {
  it('adds an input column only to rows that already have inputs', () => {
    const next = addTableColumn(STRUCTURE, 'record', { label: 'Cột riêng' })
    const columns = table(next, 'record').columns
    expect(columns).toHaveLength(3)
    expect(columns[2].label).toBe('Cột riêng')

    const [, cell] = table(next, 'record').rows[0].cells
    expect(cell).toBe('thought')
    const added = table(next, 'record').rows[0].cells[2]
    expect(fieldIds(next)).toContain(added)
    expect(next.fields.find((field) => field.id === added).label).toBe('Cột riêng — Dòng 1')
  })

  it('does not add inputs to a printed-text table', () => {
    const next = addTableColumn(STRUCTURE, 'moods')
    const moods = table(next, 'moods')
    expect(moods.columns).toHaveLength(3)
    expect(moods.rows[0].cells).toEqual([{ text: 'Vui (Happy)' }, null, null])
    expect(next.fields).toEqual(STRUCTURE.fields)
  })

  it('removes a column with its cells and their fields', () => {
    const next = removeTableColumn(STRUCTURE, 'record', 'record-col-2')
    const record = table(next, 'record')
    expect(record.columns.map((column) => column.id)).toEqual(['record-col-1'])
    expect(record.rows[0].cells).toEqual(['situation'])
    expect(fieldIds(next)).not.toContain('thought')
    expect(fieldIds(next)).toContain('situation')
  })

  it('never removes the last column', () => {
    const next = removeTableColumn(STRUCTURE, 'moods', 'moods-col-2')
    const single = removeTableColumn(next, 'moods', 'moods-col-1')
    expect(table(single, 'moods').columns).toHaveLength(1)
  })

  it('renames a column label without touching field ids', () => {
    const next = renameTableColumn(STRUCTURE, 'record', 'record-col-1', 'Tình huống (đã sửa)')
    expect(table(next, 'record').columns[0].label).toBe('Tình huống (đã sửa)')
    expect(table(next, 'record').rows[0].cells).toEqual(['situation', 'thought'])
    expect(next.fields).toEqual(STRUCTURE.fields)
  })

  it('respects the backend column cap', () => {
    const full = {
      ...STRUCTURE,
      layout: {
        type: 'table',
        tables: [
          {
            ...table(STRUCTURE, 'record'),
            columns: Array.from({ length: MAX_TABLE_COLUMNS }, (_, index) => ({
              id: `col-${index + 1}`,
              label: `Cột ${index + 1}`,
            })),
            rows: [{ id: 'row-1', label: '', cells: ['situation', 'thought'] }],
          },
        ],
      },
    }
    expect(addTableColumn(full, 'record')).toBe(full)
  })

  it('generates unique ids even when the prefix was used before', () => {
    let next = STRUCTURE
    for (let index = 0; index < 5; index += 1) next = addTableRow(next, 'record')
    const cells = table(next, 'record')
      .rows.slice(1)
      .flatMap((row) => row.cells)
    expect(new Set(cells).size).toBe(cells.length)
    expect(new Set(fieldIds(next)).size).toBe(next.fields.length)
  })
})

describe('worksheetStructure — nội dung ô', () => {
  it('writes typed text into the placeholder of an input cell', () => {
    const next = setCellContent(STRUCTURE, 'record', 'record-row-1', 0, 'Chuyện gì vừa xảy ra?')
    expect(next.fields.find((field) => field.id === 'situation').placeholder).toBe(
      'Chuyện gì vừa xảy ra?',
    )
    expect(table(next, 'record').rows[0].cells).toEqual(['situation', 'thought'])
  })

  it('clears the placeholder instead of storing an empty string', () => {
    const withText = setCellContent(STRUCTURE, 'record', 'record-row-1', 0, 'Tạm')
    const cleared = setCellContent(withText, 'record', 'record-row-1', 0, '   ')
    expect(cleared.fields.find((field) => field.id === 'situation')).not.toHaveProperty(
      'placeholder',
    )
  })

  it('edits the printed text of a book cell and turns an empty cell into text', () => {
    const edited = setCellContent(STRUCTURE, 'moods', 'moods-row-1', 0, 'Buồn (Sad)')
    expect(table(edited, 'moods').rows[0].cells[0]).toEqual({ text: 'Buồn (Sad)' })

    const filled = setCellContent(edited, 'moods', 'moods-row-1', 1, 'Ghi chú')
    expect(table(filled, 'moods').rows[0].cells[1]).toEqual({ text: 'Ghi chú' })
  })

  it('returns the cell to empty when its text is removed and it has no style', () => {
    const filled = setCellContent(STRUCTURE, 'moods', 'moods-row-1', 1, 'Ghi chú')
    const cleared = setCellContent(filled, 'moods', 'moods-row-1', 1, '')
    expect(table(cleared, 'moods').rows[0].cells[1]).toBeNull()
  })

  it('keeps the style of an emptied cell, like a painted empty cell in Excel', () => {
    const painted = setCellStyle(STRUCTURE, 'moods', 'moods-row-1', 1, { background: '#fef08a' })
    const written = setCellContent(painted, 'moods', 'moods-row-1', 1, 'Ghi chú')
    const cleared = setCellContent(written, 'moods', 'moods-row-1', 1, '')
    expect(table(cleared, 'moods').rows[0].cells[1]).toEqual({
      text: '',
      style: { background: '#fef08a' },
    })
  })

  it('ignores out-of-range coordinates', () => {
    expect(setCellContent(STRUCTURE, 'record', 'record-row-1', 9, 'x')).toBe(STRUCTURE)
    expect(setCellContent(STRUCTURE, 'record', 'nope', 0, 'x')).toBe(STRUCTURE)
  })
})

describe('worksheetStructure — định dạng ô', () => {
  it('stores the style on the field of an input cell', () => {
    const next = setCellStyle(STRUCTURE, 'record', 'record-row-1', 1, { bold: true })
    expect(next.fields.find((field) => field.id === 'thought').style).toEqual({ bold: true })
    expect(table(next, 'record').rows[0].cells).toEqual(['situation', 'thought'])
  })

  it('merges patches instead of replacing the whole style', () => {
    const bold = setCellStyle(STRUCTURE, 'record', 'record-row-1', 1, { bold: true })
    const centered = setCellStyle(bold, 'record', 'record-row-1', 1, { align: 'center' })
    expect(centered.fields.find((field) => field.id === 'thought').style).toEqual({
      bold: true,
      align: 'center',
    })

    const unbold = setCellStyle(centered, 'record', 'record-row-1', 1, { bold: false })
    expect(unbold.fields.find((field) => field.id === 'thought').style).toEqual({
      align: 'center',
    })
  })

  it('drops the field style when the last property is turned off', () => {
    const bold = setCellStyle(STRUCTURE, 'record', 'record-row-1', 1, { bold: true })
    const plain = setCellStyle(bold, 'record', 'record-row-1', 1, { bold: false })
    expect(plain.fields.find((field) => field.id === 'thought')).not.toHaveProperty('style')
  })

  it('formats a printed-text cell in place, keeping its text', () => {
    const next = setCellStyle(STRUCTURE, 'moods', 'moods-row-1', 0, { italic: true })
    expect(table(next, 'moods').rows[0].cells[0]).toEqual({
      text: 'Vui (Happy)',
      style: { italic: true },
    })
  })

  it('keeps a formatted empty cell as an object so the fill survives', () => {
    const next = setCellStyle(STRUCTURE, 'moods', 'moods-row-1', 1, { background: '#fef08a' })
    expect(table(next, 'moods').rows[0].cells[1]).toEqual({
      text: '',
      style: { background: '#fef08a' },
    })
  })

  it('returns the cell to null when the last style of an empty cell is cleared', () => {
    const painted = setCellStyle(STRUCTURE, 'moods', 'moods-row-1', 1, { bold: true })
    const cleared = setCellStyle(painted, 'moods', 'moods-row-1', 1, { bold: false })
    expect(table(cleared, 'moods').rows[0].cells[1]).toBeNull()
  })

  it('does not mutate the structure it is given', () => {
    setCellStyle(STRUCTURE, 'moods', 'moods-row-1', 0, { italic: true })
    expect(table(STRUCTURE, 'moods').rows[0].cells[0]).toEqual({ text: 'Vui (Happy)' })
  })
})

describe('worksheetStructure — nhận diện bảng có ô nhập', () => {
  it('treats printed-text tables as non-editable and input tables as editable', () => {
    expect(isInputTable(table(STRUCTURE, 'record'))).toBe(true)
    expect(isInputTable(table(STRUCTURE, 'moods'))).toBe(false)
  })

  it('keeps a table without rows editable, because its columns are inputs', () => {
    expect(isInputTable({ id: 'empty', columns: [{ id: 'c1', label: 'A' }], rows: [] })).toBe(true)
  })

  it('reads cells through the shared helpers', () => {
    const row = { cells: ['situation', { text: 'Vui' }, null] }
    expect(row.cells.map(cellFieldId)).toEqual(['situation', null, null])
    expect(row.cells.map(cellText)).toEqual([null, 'Vui', null])
  })
})
