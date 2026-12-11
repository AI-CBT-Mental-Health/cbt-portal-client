import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { CELL_FILL_COLORS } from '../domain/worksheetCellStyle'

import { WorksheetTableEditor } from './WorksheetTableEditor'

/**
 * Bảng worksheet + sửa cấu trúc **trực tiếp trên bảng**: nhãn cột sửa tại chỗ,
 * nút xoá cột trong ô tiêu đề, nút xoá dòng ở cuối dòng, "Thêm cột"/"Thêm dòng"
 * nằm trong chính bảng — không có panel nút rời bên dưới. Mỗi lần sửa thì
 * snapshot mới phải mang theo field tương ứng (backend validate chéo layout ↔
 * fields).
 */

const SNAPSHOT = {
  handoutId: 'thought-record-7col',
  title: 'Bản ghi suy nghĩ 7 cột',
  fields: [
    { id: 'situation', label: '(1) Tình huống', type: 'textarea', required: true },
    { id: 'thought', label: '(2) Suy nghĩ tự động', type: 'textarea', required: false },
  ],
  layout: {
    type: 'table',
    tables: [
      {
        id: 'record',
        title: 'Bản ghi nhận suy nghĩ (Thought Record) — 7 cột',
        columns: [
          { id: 'record-col-1', label: '(1) Tình huống' },
          { id: 'record-col-2', label: '(2) Suy nghĩ tự động' },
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

const RECORD = 'Bản ghi nhận suy nghĩ (Thought Record) — 7 cột'

function setup(props = {}) {
  const onSnapshotChange = vi.fn()
  render(
    <WorksheetTableEditor
      snapshot={SNAPSHOT}
      answers={{}}
      onChange={vi.fn()}
      onSnapshotChange={onSnapshotChange}
      {...props}
    />,
  )
  return { onSnapshotChange }
}

describe('WorksheetTableEditor', () => {
  it('renders the worksheet tables without a detached structure panel', () => {
    setup()
    expect(screen.getByRole('table', { name: `Bảng xem trước: ${RECORD}` })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Chỉnh cấu trúc bảng' })).toBeNull()
  })

  it('shows structure tools on the input table only', () => {
    setup()
    // Bảng có ô nhập → sửa được.
    expect(screen.getByLabelText(`Tên cột 1 của ${RECORD}`)).toBeInTheDocument()
    // Bảng chỉ có chữ in sẵn ("Danh sách tâm trạng") → không có công cụ.
    expect(screen.queryByLabelText('Tên cột 1 của Danh sách tâm trạng')).toBeNull()
  })

  it('adds a row from the table footer and returns the snapshot with new fields', () => {
    const { onSnapshotChange } = setup()
    fireEvent.click(screen.getByRole('button', { name: `Thêm dòng vào ${RECORD}` }))

    expect(onSnapshotChange).toHaveBeenCalledTimes(1)
    const next = onSnapshotChange.mock.calls[0][0]
    expect(next.layout.tables[0].rows).toHaveLength(2)
    expect(next.fields).toHaveLength(4)
    const ids = next.fields.map((field) => field.id)
    for (const cell of next.layout.tables[0].rows[1].cells) expect(ids).toContain(cell)
  })

  it('adds a column from the header and keeps every row aligned', () => {
    const { onSnapshotChange } = setup()
    fireEvent.click(screen.getByRole('button', { name: `Thêm cột vào ${RECORD}` }))

    const next = onSnapshotChange.mock.calls[0][0]
    const [record, moods] = next.layout.tables
    expect(record.columns).toHaveLength(3)
    expect(record.rows[0].cells).toHaveLength(3)
    expect(moods.columns).toHaveLength(2)
  })

  it('renames a column in place from the header input', () => {
    const { onSnapshotChange } = setup()
    fireEvent.change(screen.getByLabelText(`Tên cột 1 của ${RECORD}`), {
      target: { value: 'Tình huống mới' },
    })

    const next = onSnapshotChange.mock.calls.at(-1)[0]
    expect(next.layout.tables[0].columns[0].label).toBe('Tình huống mới')
  })

  it('removes a row with the delete button at the end of that row', () => {
    const { onSnapshotChange } = setup()
    fireEvent.click(screen.getByRole('button', { name: `Thêm dòng vào ${RECORD}` }))
    const afterAdd = onSnapshotChange.mock.calls.at(-1)[0]

    const { onSnapshotChange: second } = setup({ snapshot: afterAdd })
    fireEvent.click(screen.getAllByRole('button', { name: `Xoá dòng 2 của ${RECORD}` }).at(-1))
    const next = second.mock.calls.at(-1)[0]
    expect(next.layout.tables[0].rows).toHaveLength(1)
  })

  it('disables the controls that would empty the table', () => {
    setup()
    // Bảng chỉ có 1 dòng → không xoá được dòng cuối.
    expect(screen.getByRole('button', { name: `Xoá dòng 1 của ${RECORD}` })).toBeDisabled()
    // Bảng có 2 cột → xoá được 1 cột.
    expect(screen.getByRole('button', { name: `Xoá cột 1 của ${RECORD}` })).toBeEnabled()
  })

  it('keeps the last remaining column of a single-column table', () => {
    const single = {
      ...SNAPSHOT,
      layout: {
        type: 'table',
        tables: [
          {
            id: 'record',
            title: 'Bảng một cột',
            columns: [{ id: 'record-col-1', label: '(1) Tình huống' }],
            rows: [{ id: 'record-row-1', label: '', cells: ['situation'] }],
          },
        ],
      },
    }
    render(
      <WorksheetTableEditor
        snapshot={single}
        answers={{}}
        onChange={vi.fn()}
        onSnapshotChange={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'Xoá cột 1 của Bảng một cột' })).toBeDisabled()
  })

  it('hides the inline structure tools in read-only mode', () => {
    setup({ readOnly: true })
    expect(screen.queryByLabelText(`Tên cột 1 của ${RECORD}`)).toBeNull()
    expect(screen.queryByRole('button', { name: `Thêm dòng vào ${RECORD}` })).toBeNull()
    expect(screen.getByLabelText('(1) Tình huống')).toBeInTheDocument()
  })

  it('keeps structure tools while every cell content stays editable in preview mode', () => {
    setup({ inputsReadOnly: true })

    // Bản xem trước lúc soạn bài: sửa cấu trúc được…
    expect(screen.getByLabelText(`Tên cột 1 của ${RECORD}`)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Thêm dòng vào ${RECORD}` })).toBeInTheDocument()
    // …và nội dung của ô sửa được tại chỗ như bảng tính: ô đang giữ câu hỏi in
    // sẵn của sách, không phải ô trả lời của bệnh nhân.
    expect(screen.getByLabelText(`Nội dung ô (1) Tình huống của ${RECORD}`)).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: '(1) Tình huống' })).toBeNull()
  })

  it('writes a typed cell content back into the snapshot', () => {
    const { onSnapshotChange } = setup({ inputsReadOnly: true })
    fireEvent.change(screen.getByLabelText(`Nội dung ô (1) Tình huống của ${RECORD}`), {
      target: { value: 'Chuyện gì vừa xảy ra?' },
    })

    const next = onSnapshotChange.mock.calls.at(-1)[0]
    const field = next.fields.find((item) => item.id === 'situation')
    expect(field.placeholder).toBe('Chuyện gì vừa xảy ra?')
  })

  it('formats the selected cell and keeps the style on its field', () => {
    const { onSnapshotChange } = setup({ inputsReadOnly: true })
    fireEvent.focus(screen.getByLabelText(`Nội dung ô (2) Suy nghĩ tự động của ${RECORD}`))
    fireEvent.click(
      screen.getByRole('button', {
        name: `In đậm ô (2) Suy nghĩ tự động, dòng 1 của ${RECORD}`,
      }),
    )

    const next = onSnapshotChange.mock.calls.at(-1)[0]
    const field = next.fields.find((item) => item.id === 'thought')
    expect(field.style).toEqual({ bold: true })
  })

  it('formats a printed-text cell in place, not through a field', () => {
    const { onSnapshotChange } = setup({ inputsReadOnly: true })
    const cellLabel = 'Cột 2, dòng 1 của Danh sách tâm trạng'
    fireEvent.focus(screen.getByLabelText(`Nội dung ô Cột 2 của Danh sách tâm trạng`))
    fireEvent.click(screen.getByRole('button', { name: `In đậm ô ${cellLabel}` }))

    const next = onSnapshotChange.mock.calls.at(-1)[0]
    expect(next.layout.tables[1].rows[0].cells[1]).toEqual({ text: '', style: { bold: true } })
  })

  it('paints the background of an empty cell from the color menu', () => {
    const { onSnapshotChange } = setup({ inputsReadOnly: true })
    fireEvent.focus(screen.getByLabelText(`Nội dung ô Cột 2 của Danh sách tâm trạng`))
    fireEvent.click(
      screen.getByRole('button', { name: 'Màu nền ô Cột 2, dòng 1 của Danh sách tâm trạng' }),
    )
    fireEvent.click(screen.getByRole('button', { name: `Màu nền ${CELL_FILL_COLORS[0]}` }))

    const next = onSnapshotChange.mock.calls.at(-1)[0]
    expect(next.layout.tables[1].rows[0].cells[1]).toEqual({
      text: '',
      style: { background: CELL_FILL_COLORS[0] },
    })
  })

  it('does not show the format toolbar until a cell is selected', () => {
    setup({ inputsReadOnly: true })
    expect(screen.queryByRole('toolbar')).toBeNull()
    fireEvent.focus(screen.getByLabelText(`Nội dung ô (1) Tình huống của ${RECORD}`))
    expect(screen.getByRole('toolbar')).toBeInTheDocument()
  })

  it('does not show structure tools without a snapshot change handler', () => {
    render(<WorksheetTableEditor snapshot={SNAPSHOT} answers={{}} onChange={vi.fn()} />)
    expect(screen.queryByLabelText(`Tên cột 1 của ${RECORD}`)).toBeNull()
  })

  it('selects a range by dragging across cells and formats all of them at once', () => {
    const { onSnapshotChange } = setup({ inputsReadOnly: true })
    const first = screen.getByLabelText(`Nội dung ô (1) Tình huống của ${RECORD}`).closest('td')
    const second = screen
      .getByLabelText(`Nội dung ô (2) Suy nghĩ tự động của ${RECORD}`)
      .closest('td')

    fireEvent.pointerDown(first, { button: 0 })
    fireEvent.pointerEnter(second)
    fireEvent.pointerUp(window)

    // Nhãn nói rõ đang chọn 2 ô — quan trọng cho trình đọc màn hình.
    expect(screen.getByRole('toolbar')).toHaveAccessibleName(
      `Định dạng ô 2 ô ((1) Tình huống–(2) Suy nghĩ tự động, dòng 1) của ${RECORD}`,
    )
    fireEvent.click(
      screen.getByRole('button', {
        name: `In đậm ô 2 ô ((1) Tình huống–(2) Suy nghĩ tự động, dòng 1) của ${RECORD}`,
      }),
    )

    const next = onSnapshotChange.mock.calls.at(-1)[0]
    expect(next.fields.find((field) => field.id === 'situation').style).toEqual({ bold: true })
    expect(next.fields.find((field) => field.id === 'thought').style).toEqual({ bold: true })
  })

  it('clears the content of every selected cell in one step', () => {
    const withText = {
      ...SNAPSHOT,
      fields: SNAPSHOT.fields.map((field) => ({ ...field, placeholder: 'Nội dung cũ' })),
    }
    const { onSnapshotChange } = setup({ inputsReadOnly: true, snapshot: withText })
    const first = screen.getByLabelText(`Nội dung ô (1) Tình huống của ${RECORD}`).closest('td')
    const second = screen
      .getByLabelText(`Nội dung ô (2) Suy nghĩ tự động của ${RECORD}`)
      .closest('td')

    fireEvent.pointerDown(first, { button: 0 })
    fireEvent.pointerEnter(second)
    fireEvent.pointerUp(window)
    fireEvent.keyDown(screen.getByRole('table', { name: `Bảng xem trước: ${RECORD}` }), {
      key: 'Delete',
    })

    const next = onSnapshotChange.mock.calls.at(-1)[0]
    for (const field of next.fields) expect(field).not.toHaveProperty('placeholder')
  })

  it('widens a column from the resize handle with the keyboard', () => {
    const { onSnapshotChange } = setup()
    fireEvent.keyDown(screen.getByRole('button', { name: `Độ rộng cột 1 của ${RECORD}` }), {
      key: 'ArrowRight',
    })

    const next = onSnapshotChange.mock.calls.at(-1)[0]
    expect(next.layout.tables[0].columns[0].width).toBeGreaterThan(0)
  })

  it('offers a move handle for the selected cell', () => {
    setup({ inputsReadOnly: true })
    fireEvent.pointerDown(
      screen.getByLabelText(`Nội dung ô (1) Tình huống của ${RECORD}`).closest('td'),
      { button: 0 },
    )
    fireEvent.pointerUp(window)
    expect(
      screen.getByRole('button', { name: `Di chuyển (1) Tình huống, dòng 1 của ${RECORD}` }),
    ).toBeInTheDocument()
  })
})
