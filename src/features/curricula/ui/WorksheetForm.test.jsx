import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { WorksheetForm } from './WorksheetForm'

/**
 * WorksheetForm đọc layout chuẩn của backend `{ type: 'table', tables: [...] }`
 * (xem `api-cbt-portal-client/.../worksheetLayout.ts`): `columns[].id` và
 * `rows[].cells[]` đều là field id phẳng trong `fields`.
 */

const FIELDS = [
  { id: 'situation', label: 'Tình huống', type: 'textarea', required: true },
  { id: 'thought', label: 'Suy nghĩ tự động', type: 'textarea' },
  { id: 'emotion', label: 'Cảm xúc', type: 'text' },
  { id: 'mood', label: 'Khí sắc (0–100)', type: 'number', min: 0, max: 100 },
]

function snapshot(layout, fields = FIELDS) {
  return { handoutId: 'h1', title: 'Worksheet', fields, layout }
}

describe('WorksheetForm layout', () => {
  it('renders every table of the modern layout, not only the first', () => {
    render(
      <WorksheetForm
        snapshot={snapshot({
          type: 'table',
          tables: [
            {
              id: 'table-1',
              title: 'Bảng suy nghĩ',
              columns: [
                { id: 'situation', label: 'Tình huống' },
                { id: 'thought', label: 'Suy nghĩ' },
              ],
              rows: [{ id: 'row-1', label: 'Bước 1', cells: ['situation', 'thought'] }],
            },
            {
              id: 'table-2',
              title: 'Bảng cảm xúc',
              columns: [{ id: 'emotion', label: 'Cảm xúc' }],
              rows: [{ id: 'row-2', label: 'Bước 2', cells: ['emotion'] }],
            },
          ],
        })}
        answers={{}}
        onChange={vi.fn()}
      />,
    )

    expect(screen.getByRole('region', { name: 'Bảng suy nghĩ' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Bảng cảm xúc' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /Tình huống/ })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /Suy nghĩ tự động/ })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /Cảm xúc/ })).toBeInTheDocument()
  })

  it('maps cells by column so a null cell renders no input', () => {
    render(
      <WorksheetForm
        snapshot={snapshot({
          type: 'table',
          tables: [
            {
              id: 'table-1',
              columns: [
                { id: 'situation', label: 'Tình huống' },
                { id: 'thought', label: 'Suy nghĩ' },
              ],
              rows: [{ id: 'row-1', label: '', cells: ['situation', null] }],
            },
          ],
        })}
        answers={{}}
        onChange={vi.fn()}
      />,
    )

    expect(screen.getByRole('textbox', { name: /Tình huống/ })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /Suy nghĩ tự động/ })).toBeNull()
  })

  it('gives each table cell a unique DOM id across tables', () => {
    const { container } = render(
      <WorksheetForm
        snapshot={snapshot({
          type: 'table',
          tables: [
            {
              id: 'table-1',
              columns: [{ id: 'situation', label: 'Tình huống' }],
              rows: [{ id: 'row-1', label: '', cells: ['situation'] }],
            },
            {
              id: 'table-2',
              columns: [{ id: 'thought', label: 'Suy nghĩ tự động' }],
              rows: [{ id: 'row-2', label: '', cells: ['thought'] }],
            },
          ],
        })}
        answers={{}}
        onChange={vi.fn()}
      />,
    )

    const ids = Array.from(container.querySelectorAll('textarea')).map((el) => el.id)
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
    // Mỗi label trỏ đúng control của bảng nó.
    for (const el of container.querySelectorAll('textarea')) {
      expect(container.querySelector(`label[for="${el.id}"]`)).toBeTruthy()
    }
  })

  it('keeps column fields visible when a table has no rows', () => {
    render(
      <WorksheetForm
        snapshot={snapshot({
          type: 'table',
          tables: [
            {
              id: 'table-1',
              columns: [{ id: 'mood', label: 'Khí sắc (0–100)' }],
              rows: [],
            },
          ],
        })}
        answers={{}}
        onChange={vi.fn()}
      />,
    )

    expect(screen.getByRole('spinbutton', { name: /Khí sắc/ })).toBeInTheDocument()
  })

  it('still reads the legacy flat columns/rows layout as a single table', () => {
    render(
      <WorksheetForm
        snapshot={snapshot({
          type: 'table',
          columns: [
            { id: 'situation', label: 'Tình huống' },
            { id: 'thought', label: 'Suy nghĩ' },
          ],
          rows: [
            { id: 'row-1', label: 'Bước 1' },
            { id: 'row-2', label: 'Bước 2' },
          ],
        })}
        answers={{}}
        onChange={vi.fn()}
      />,
    )

    // Mỗi field chỉ được vẽ 1 lần dù có nhiều dòng nhãn.
    expect(screen.getAllByRole('textbox', { name: /Tình huống/ })).toHaveLength(1)
    expect(screen.getAllByRole('textbox', { name: /Suy nghĩ tự động/ })).toHaveLength(1)
    expect(screen.getByText('Bước 2')).toBeInTheDocument()
  })

  it('renders fields outside the layout as a supplementary section', () => {
    render(
      <WorksheetForm
        snapshot={snapshot({
          type: 'table',
          tables: [
            {
              id: 'table-1',
              columns: [{ id: 'situation', label: 'Tình huống' }],
              rows: [{ id: 'row-1', label: '', cells: ['situation'] }],
            },
          ],
        })}
        answers={{}}
        onChange={vi.fn()}
      />,
    )

    expect(screen.getByRole('region', { name: 'Các mục bổ sung' })).toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: /Khí sắc/ })).toBeInTheDocument()
  })

  it('readOnly shows a zero answer instead of treating it as empty', () => {
    render(
      <WorksheetForm
        snapshot={snapshot(null, [FIELDS[3]])}
        answers={{ mood: 0 }}
        onChange={vi.fn()}
        readOnly
      />,
    )

    expect(screen.getByText('0')).toBeInTheDocument()
    expect(screen.queryByText('— Không có nội dung —')).toBeNull()
  })
})
