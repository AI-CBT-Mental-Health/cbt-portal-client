import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { STATIC_HANDOUTS } from '../data/staticHandouts'

import { WorksheetLibrary } from './WorksheetLibrary'

vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))

function renderLibrary(props = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <WorksheetLibrary {...props} />
    </QueryClientProvider>,
  )
}

describe('WorksheetLibrary', () => {
  it('preserves the two solution columns from textbook page 117 without adding a step column', () => {
    renderLibrary()
    fireEvent.click(screen.getByRole('button', { name: 'SOLVED: Bài tập giải quyết vấn đề' }))
    const tables = screen.getAllByRole('table')
    expect(
      within(tables[0])
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Ưu điểm', 'Nhược điểm'])
    expect(
      within(tables[1])
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Bước', 'Nội dung', 'Thời gian'])
  })
  it('opens the actual editable table when clicking a template title', () => {
    renderLibrary({ onSelect: vi.fn() })
    fireEvent.click(screen.getByRole('button', { name: 'Bản ghi suy nghĩ 7 cột' }))
    const preview = screen.getByRole('region', { name: 'Xem thử worksheet' })
    expect(within(preview).getAllByRole('table')).toHaveLength(1)
    expect(within(preview).getAllByRole('textbox')).toHaveLength(7)
  })

  it('renders the seven textbook worksheets from the global catalog', () => {
    renderLibrary()
    expect(STATIC_HANDOUTS).toHaveLength(7)
    expect(screen.getAllByRole('button', { name: /Xem trước \/ làm thử:/ })).toHaveLength(7)
  })

  it('renders a stored envelope as one editable table and passes the full layout when selected', () => {
    const original = STATIC_HANDOUTS[0]
    const onSelect = vi.fn()
    renderLibrary({
      items: [
        {
          ...original,
          id: 'personal-envelope',
          scope: 'personal',
          layout: undefined,
          fields: JSON.stringify({ fields: original.fields, layout: original.layout }),
        },
      ],
      onSelect,
    })
    fireEvent.click(screen.getByRole('button', { name: original.title }))
    expect(screen.getAllByRole('table')).toHaveLength(1)
    expect(screen.getAllByRole('textbox')).toHaveLength(original.fields.length)
    fireEvent.click(screen.getByRole('button', { name: 'Sử dụng bài tập này' }))
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ fields: original.fields, layout: original.layout }),
    )
  })

  it('puts the list inside the bounded, focusable ScrollView region', () => {
    renderLibrary()
    const region = screen.getByRole('region', { name: 'Danh sách worksheet' })
    expect(region).toHaveAttribute('tabindex', '0')
    expect(screen.getByTestId('scroll-view-frame').style.height).toBeTruthy()
  })

  it('previews a worksheet as a table with citation and scope', () => {
    renderLibrary()
    fireEvent.click(
      screen.getByRole('button', { name: /Xem trước \/ làm thử: Bản ghi suy nghĩ 7 cột/ }),
    )
    const preview = screen.getByRole('region', { name: 'Xem thử worksheet' })
    expect(within(preview).getByText('Mẫu dùng chung')).toBeInTheDocument()
    expect(within(preview).getByText(/Nguồn: VA MIRECC · Provider Guide 2021/)).toBeInTheDocument()
    expect(within(preview).getByRole('table', { name: /Bảng xem trước/ })).toBeInTheDocument()
  })

  it('previews Rating Moods as a two-column event table plus the printed 6-column mood grid', () => {
    renderLibrary()
    fireEvent.click(
      screen.getByRole('button', { name: /Xem trước \/ làm thử: Đánh giá tâm trạng/ }),
    )
    const preview = screen.getByRole('region', { name: 'Xem thử worksheet' })
    const tables = within(preview).getAllByRole('table')
    expect(tables).toHaveLength(2)

    // Bảng sự kiện: 2 cột như sách, mỗi dòng một ô sự kiện + một ô điểm.
    expect(
      within(tables[0])
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Sự kiện', 'Tâm trạng (0–100)'])
    expect(within(tables[0]).getAllByRole('textbox')).toHaveLength(4)
    expect(within(tables[0]).getAllByRole('spinbutton')).toHaveLength(4)

    // Lưới tâm trạng: 6 ô chữ nằm cạnh nhau trên một dòng, không phải 6 hàng
    // mỗi hàng một ô gộp hết chiều ngang.
    const gridRows = tables[1].querySelectorAll('tbody tr')
    expect(gridRows).toHaveLength(5)
    for (const row of gridRows) expect(row.querySelectorAll('td')).toHaveLength(6)
    expect(within(tables[1]).queryByRole('textbox')).toBeNull()
    expect(within(tables[1]).getByText('Lo âu (Anxious)')).toBeInTheDocument()
  })

  it('lets the user try the form and reset it', () => {
    renderLibrary()
    fireEvent.click(
      screen.getByRole('button', { name: /Xem trước \/ làm thử: Bản ghi suy nghĩ 7 cột/ }),
    )
    const input = screen.getAllByLabelText(/Điều gì thực sự đã xảy ra/)[0]
    fireEvent.change(input, { target: { value: 'Nội dung thử' } })
    expect(input).toHaveValue('Nội dung thử')
    fireEvent.click(screen.getByRole('button', { name: 'Xóa nội dung thử' }))
    expect(input).toHaveValue('')
  })

  it('returns to the catalog keeping the filters', () => {
    renderLibrary()
    fireEvent.change(screen.getByLabelText('Tìm bài tập'), { target: { value: '7 cột' } })
    expect(screen.getAllByRole('button', { name: /Xem trước \/ làm thử:/ })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: /Xem trước \/ làm thử:/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại kho bài tập' }))
    expect(screen.getByLabelText('Tìm bài tập')).toHaveValue('7 cột')
  })

  it('opens the personal copy editor with title, description and inline structure controls', () => {
    renderLibrary()
    fireEvent.click(
      screen.getByRole('button', { name: /Xem trước \/ làm thử: Bản ghi suy nghĩ 7 cột/ }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Lưu bản sao cá nhân' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByLabelText(/Tiêu đề/)).toBeInTheDocument()
    expect(screen.getByLabelText('Mô tả')).toBeInTheDocument()
    // Cấu trúc sửa ngay trên bảng: nhãn cột sửa tại chỗ, thêm dòng ở chân bảng.
    expect(
      screen.getByLabelText(/Tên cột 1 của Bản ghi nhận suy nghĩ \(Thought Record\) — 7 cột/),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Thêm dòng vào/ }).length).toBeGreaterThan(0)
  })

  it('does not offer a personal copy for personal handouts', () => {
    const personal = [{ ...STATIC_HANDOUTS[0], id: 'own-1', scope: 'personal' }]
    renderLibrary({ items: personal })
    fireEvent.click(screen.getByRole('button', { name: /Xem trước \/ làm thử:/ }))
    expect(screen.queryByRole('button', { name: 'Lưu bản sao cá nhân' })).toBeNull()
  })

  it('shows the textbook source of each worksheet in the catalog list', () => {
    renderLibrary()
    expect(screen.getAllByLabelText('Nguồn trích dẫn')[0]).toHaveTextContent(
      /Nguồn: VA MIRECC · Provider Guide 2021/,
    )
  })

  it('renders catalog entries as shared Card surfaces instead of raw articles', () => {
    const { container } = renderLibrary()
    expect(container.querySelector('article')).toBeNull()
    expect(screen.getAllByRole('button', { name: /Xem trước \/ làm thử:/ })).toHaveLength(7)
  })

  it('shows an explicit loading state', () => {
    renderLibrary({ items: [], isLoading: true })
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải kho bài tập…')
  })

  it('shows an explicit error with a retry action instead of an empty catalog', () => {
    const onRetry = vi.fn()
    renderLibrary({ items: [], error: new Error('mất kết nối'), onRetry })
    expect(screen.getByRole('alert')).toHaveTextContent('Không tải được kho bài tập')
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(onRetry).toHaveBeenCalled()
  })
})
