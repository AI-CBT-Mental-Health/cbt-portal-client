import { describe, expect, it } from 'vitest'

import {
  answersFromWorksheetRows,
  buildWorksheetSnapshot,
  missingRequiredFields,
  worksheetRowsFromAnswers,
} from './worksheetAssignment'

/**
 * Domain worksheet dùng chung cho FE.
 *
 * Trọng tâm: ảnh chụp (snapshot) phải **ổn định** — bài giao luôn truy được
 * về đúng worksheet đã chọn, không khớp theo tiêu đề. Vì vậy mọi thao tác
 * đều dựa trên `handoutId` + `source` + `catalogVersion` chứ không phải
 * so khớp chuỗi.
 */
describe('buildWorksheetSnapshot', () => {
  it('captures the handout provenance so the assignment stays traceable', () => {
    const snapshot = buildWorksheetSnapshot({
      id: 'thought-record-7col',
      title: 'Thought Record 7-cột',
      category: 'cognitive',
      duration: '20-30 phút',
      source: 'Provider Guide p.145, 147',
      description: 'Bảng 7 cột.',
      version: 2,
      fields: [{ id: 'situation', label: '(1) Tình huống', type: 'textarea', required: true }],
    })

    expect(snapshot).toMatchObject({
      handoutId: 'thought-record-7col',
      title: 'Thought Record 7-cột',
      // Dấu trang in của sách (kể cả dạng tiếng Anh "p.145") bị gỡ khỏi nguồn.
      source: 'Provider Guide',
      catalogVersion: 2,
    })
  })

  it('parses the JSON string the catalog stores in the ntext column', () => {
    const snapshot = buildWorksheetSnapshot({
      id: 'abc-functional',
      title: 'ABC Functional Analysis',
      fields: JSON.stringify([
        { id: 'antecedent', label: 'Antecedent', type: 'textarea', required: true },
      ]),
    })

    expect(snapshot?.fields).toHaveLength(1)
    expect(snapshot?.fields[0]?.id).toBe('antecedent')
  })

  it('accepts the legacy `key` identifier used by the seeded worksheets', () => {
    const snapshot = buildWorksheetSnapshot({
      id: 'bridging-sessions',
      title: 'Bridging Sessions',
      fields: [{ key: 'mainPoints', label: 'Điểm chính', type: 'textarea', required: true }],
    })

    expect(snapshot?.fields[0]?.id).toBe('mainPoints')
  })

  it('drops fields whose type cannot be rendered in a flat form', () => {
    const snapshot = buildWorksheetSnapshot({
      id: 'mixed',
      title: 'Mixed',
      fields: [
        { id: 'ok', label: 'Ô được', type: 'text' },
        { id: 'table', label: 'Bảng', type: 'table' },
      ],
    })

    expect(snapshot?.fields.map((f) => f.id)).toEqual(['ok'])
  })

  it('returns null when the handout has no usable field', () => {
    expect(buildWorksheetSnapshot({ id: 'x', title: 'X', fields: [] })).toBeNull()
    expect(buildWorksheetSnapshot(null)).toBeNull()
  })

  it('survives a corrupt fields payload instead of throwing', () => {
    expect(buildWorksheetSnapshot({ id: 'x', title: 'X', fields: '{not json' })).toBeNull()
  })

  it('keeps the cell style of fields and printed cells', () => {
    const snapshot = buildWorksheetSnapshot({
      id: 'styled',
      title: 'Có định dạng',
      fields: [
        { id: 'situation', label: '(1) Tình huống', type: 'textarea', style: { bold: true } },
      ],
      layout: {
        type: 'table',
        tables: [
          {
            id: 'table-1',
            title: 'Bảng',
            columns: [
              { id: 'col-1', label: 'A' },
              { id: 'col-2', label: 'B' },
            ],
            rows: [
              {
                id: 'row-1',
                label: '',
                cells: ['situation', { text: 'Vui', style: { background: '#fef08a' } }],
              },
            ],
          },
        ],
      },
    })

    expect(snapshot?.fields[0]?.style).toEqual({ bold: true })
    expect(snapshot?.layout?.tables[0]?.rows[0]?.cells).toEqual([
      'situation',
      { text: 'Vui', style: { background: '#fef08a' } },
    ])
  })

  it('drops a printed cell that has neither text nor style', () => {
    const snapshot = buildWorksheetSnapshot({
      id: 'empty-cell',
      title: 'Ô rỗng',
      fields: [{ id: 'a', label: 'A', type: 'text' }],
      layout: {
        type: 'table',
        tables: [
          {
            id: 'table-1',
            title: 'Bảng',
            columns: [{ id: 'col-1', label: 'A' }],
            rows: [{ id: 'row-1', label: '', cells: [{ text: '' }] }],
          },
        ],
      },
    })

    expect(snapshot?.layout?.tables[0]?.rows[0]?.cells).toEqual([null])
  })
})

describe('worksheetRowsFromAnswers', () => {
  const snapshot = buildWorksheetSnapshot({
    id: 'tr',
    title: 'Thought Record',
    fields: [
      { id: 'situation', label: '(1) Tình huống', type: 'textarea', required: true },
      { id: 'rateMoodNow', label: '(7) Tâm trạng', type: 'number' },
    ],
  })

  it('sends only the fields the client actually filled', () => {
    expect(worksheetRowsFromAnswers(snapshot, { situation: 'Họp trễ' })).toEqual([
      { fieldId: 'situation', value: 'Họp trễ' },
    ])
  })

  it('keeps the snapshot field order regardless of the answer order', () => {
    const rows = worksheetRowsFromAnswers(snapshot, {
      rateMoodNow: '30',
      situation: 'Họp trễ',
    })
    expect(rows.map((r) => r.fieldId)).toEqual(['situation', 'rateMoodNow'])
  })

  it('ignores blank answers so the backend reports the missing required field', () => {
    expect(worksheetRowsFromAnswers(snapshot, { situation: '   ' })).toEqual([])
  })

  it('returns an empty list when there is no snapshot', () => {
    expect(worksheetRowsFromAnswers(null, { situation: 'x' })).toEqual([])
  })
})

describe('missingRequiredFields', () => {
  const snapshot = buildWorksheetSnapshot({
    id: 'tr',
    title: 'Thought Record',
    fields: [
      { id: 'situation', label: '(1) Tình huống', type: 'textarea', required: true },
      { id: 'note', label: 'Ghi chú', type: 'text' },
    ],
  })

  it('lists only the required fields still left blank', () => {
    expect(missingRequiredFields(snapshot, { note: 'x' })).toEqual(['(1) Tình huống'])
  })

  it('treats whitespace as blank', () => {
    expect(missingRequiredFields(snapshot, { situation: '  ' })).toEqual(['(1) Tình huống'])
  })

  it('returns an empty list when everything required is filled', () => {
    expect(missingRequiredFields(snapshot, { situation: 'Họp trễ' })).toEqual([])
  })
})

describe('answersFromWorksheetRows', () => {
  it('maps the submitted rows back onto the field ids', () => {
    const answers = answersFromWorksheetRows(null, [{ fieldId: 'situation', value: 'Họp trễ' }])
    expect(answers).toEqual({ situation: 'Họp trễ' })
  })

  it('ignores malformed rows', () => {
    expect(answersFromWorksheetRows({}, [{ fieldId: 1, value: 'x' }])).toEqual({})
  })
})
