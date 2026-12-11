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
  it('uses the textbook label column without adding a duplicate Step column', () => {
    render(
      <WorksheetForm
        snapshot={snapshot(
          {
            type: 'table',
            tables: [
              {
                id: 'time',
                title: 'Lịch',
                columns: [
                  { id: 'time', label: 'Thời gian' },
                  { id: 'activity', label: 'Hoạt động' },
                ],
                rows: [{ id: 'morning', label: '6–7 AM', cells: [null, 'situation'] }],
              },
            ],
          },
          [FIELDS[0]],
        )}
        answers={{}}
        onChange={vi.fn()}
      />,
    )
    expect(screen.getAllByRole('columnheader')).toHaveLength(2)
    expect(screen.getByRole('rowheader', { name: '6–7 AM' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Bước' })).toBeNull()
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
  })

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
        snapshot={snapshot(
          {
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
          },
          [FIELDS[0]],
        )}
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
    // Mỗi ô có tên truy cập riêng dù nhãn được ẩn trong ô bảng.
    for (const el of container.querySelectorAll('textarea')) {
      expect(el).toHaveAccessibleName()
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

  it('renders a printed-text grid as real columns without inventing inputs', () => {
    const { container } = render(
      <WorksheetForm
        snapshot={snapshot(
          {
            type: 'table',
            tables: [
              {
                id: 'rating-moods',
                title: 'Danh sách tâm trạng',
                columns: ['', '', '', '', '', ''].map((label, index) => ({
                  id: `moods-col-${index + 1}`,
                  label,
                })),
                rows: [
                  {
                    id: 'mood-row-1',
                    label: '',
                    cells: ['Tức giận (Angry)', 'Lo âu (Anxious)', 'Xấu hổ (Ashamed)'].map(
                      (text) => ({ text }),
                    ),
                  },
                ],
              },
            ],
          },
          // Chỉ các field của bảng, không thêm mục ngoài bảng.
          [FIELDS[0]],
        )}
        answers={{}}
        onChange={vi.fn()}
      />,
    )

    // Lưới chữ của sách là 3 ô nằm cạnh nhau trên một dòng (không phải 3 hàng,
    // mỗi hàng một ô gộp toàn chiều ngang).
    const rows = container.querySelectorAll('tbody tr')
    expect(rows).toHaveLength(1)
    const cells = Array.from(rows[0].querySelectorAll('td'))
    expect(cells).toHaveLength(6)
    expect(cells[0]).toHaveTextContent('Tức giận (Angry)')
    expect(cells[1]).toHaveTextContent('Lo âu (Anxious)')
    expect(cells[2]).toHaveTextContent('Xấu hổ (Ashamed)')
    expect(cells[3]).not.toHaveTextContent('Tức giận')
    // Không có ô nhập nào được sinh ra cho lưới chữ in sẵn.
    expect(rows[0].querySelectorAll('input, textarea')).toHaveLength(0)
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
