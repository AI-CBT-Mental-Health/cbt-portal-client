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
  it('renders the seven textbook worksheets from the global catalog', () => {
    renderLibrary()
    expect(STATIC_HANDOUTS).toHaveLength(7)
    expect(screen.getAllByRole('button', { name: /Xem trước \/ làm thử:/ })).toHaveLength(7)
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
    expect(
      within(preview).getByRole('table', { name: /Bảng xem trước/ }),
    ).toBeInTheDocument()
  })

  it('lets the user try the form and reset it', () => {
    renderLibrary()
    fireEvent.click(
      screen.getByRole('button', { name: /Xem trước \/ làm thử: Bản ghi suy nghĩ 7 cột/ }),
    )
    const input = screen.getAllByLabelText(/Tình huống/)[0]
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

  it('opens the personal copy editor with title, description and structure controls', () => {
    renderLibrary()
    fireEvent.click(
      screen.getByRole('button', { name: /Xem trước \/ làm thử: Bản ghi suy nghĩ 7 cột/ }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Lưu bản sao cá nhân' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByLabelText(/Tiêu đề/)).toBeInTheDocument()
    expect(screen.getByLabelText('Mô tả')).toBeInTheDocument()
    expect(screen.getByLabelText('Tên cột 1')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thêm dòng' })).toBeInTheDocument()
  })

  it('does not offer a personal copy for personal handouts', () => {
    const personal = [{ ...STATIC_HANDOUTS[0], id: 'own-1', scope: 'personal' }]
    renderLibrary({ items: personal })
    fireEvent.click(screen.getByRole('button', { name: /Xem trước \/ làm thử:/ }))
    expect(screen.queryByRole('button', { name: 'Lưu bản sao cá nhân' })).toBeNull()
  })

  it('shows the textbook source of each worksheet in the catalog list', () => {
    renderLibrary()
    expect(
      screen.getAllByLabelText('Nguồn trích dẫn')[0],
    ).toHaveTextContent(/Nguồn: VA MIRECC · Provider Guide 2021/)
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
