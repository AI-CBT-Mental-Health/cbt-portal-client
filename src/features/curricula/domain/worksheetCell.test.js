import { describe, expect, it } from 'vitest'

import { normalizeWorksheetTables } from './worksheetCell'

/**
 * Snapshot cũ trong DB lưu tiêu đề bảng/nhãn cột kèm dấu trang in của sách
 * (`Đánh giá tâm trạng (tr.158)`). Người làm bài không cần số trang, nên mọi
 * chữ đọc qua `normalizeWorksheetTables` phải sạch dấu trang.
 */
describe('normalizeWorksheetTables — bỏ dấu trang in khỏi chữ hiển thị', () => {
  const layout = {
    type: 'table',
    tables: [
      {
        id: 'rating-events',
        title: 'Đánh giá tâm trạng (tr.158)',
        columns: [{ id: 'c1', label: 'Sự kiện (tr. 158)' }],
        rows: [
          {
            id: 'r1',
            label: 'Tâm trạng, tr. 145',
            cells: [{ text: 'Ghi chú (tr.145, 147)' }],
          },
        ],
      },
    ],
  }

  it('bỏ dấu trang ở tiêu đề bảng', () => {
    expect(normalizeWorksheetTables(layout)[0].title).toBe('Đánh giá tâm trạng')
  })

  it('bỏ dấu trang ở nhãn cột và nhãn dòng', () => {
    const [table] = normalizeWorksheetTables(layout)
    expect(table.columns[0].label).toBe('Sự kiện')
    expect(table.rows[0].label).toBe('Tâm trạng')
  })

  it('bỏ dấu trang ở chữ in sẵn trong ô nhưng giữ định dạng', () => {
    const [table] = normalizeWorksheetTables(layout)
    expect(table.rows[0].cells[0]).toEqual({ text: 'Ghi chú' })
  })

  it('giữ nguyên style của ô chữ khi bỏ dấu trang', () => {
    const [table] = normalizeWorksheetTables({
      type: 'table',
      tables: [
        {
          id: 't',
          columns: [{ id: 'c1', label: 'Cột' }],
          rows: [{ id: 'r1', cells: [{ text: 'Ô (tr. 9)', style: { bold: true } }] }],
        },
      ],
    })
    expect(table.rows[0].cells[0]).toEqual({ text: 'Ô', style: { bold: true } })
  })

  it('giữ ô nhập (id field) nguyên vẹn, không đổi thành object', () => {
    const [table] = normalizeWorksheetTables({
      type: 'table',
      tables: [
        { id: 't', columns: [{ id: 'c1', label: '' }], rows: [{ id: 'r1', cells: ['f1'] }] },
      ],
    })
    expect(table.rows[0].cells[0]).toBe('f1')
  })

  it('dữ liệu cũ chỉ có columns/rows phẳng vẫn được chuẩn hoá sạch', () => {
    const tables = normalizeWorksheetTables({
      type: 'table',
      columns: [{ id: 'c1', label: 'Nội dung (tr. 12)' }],
      rows: [{ label: 'Nhãn tr. 12' }],
    })
    expect(tables[0].columns[0].label).toBe('Nội dung')
    expect(tables[0].rows[0].label).toBe('Nhãn')
  })
})
