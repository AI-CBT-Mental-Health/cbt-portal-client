import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { AdminLibraryPage } from './AdminLibraryPage'

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminLibraryPage />
    </QueryClientProvider>,
  )
}

describe('static exercise library', () => {
  it('shows the catalog without upload or editing controls', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: 'Kho bài tập CBT' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Tải lên|Thêm handout|Xóa bài tập/ })).toBeNull()
    expect(screen.getAllByRole('button', { name: /Xem trước \/ làm thử:/ })).toHaveLength(7)
  })
  it('filters exercises and lets users try and reset the actual worksheet form', () => {
    renderPage()
    fireEvent.change(screen.getByLabelText('Tìm bài tập'), { target: { value: '7 cột' } })
    expect(screen.getAllByRole('button', { name: /Xem trước \/ làm thử:/ })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: /Xem trước \/ làm thử:/ }))
    const input = screen.getByLabelText(/Điều gì thực sự đã xảy ra/)
    fireEvent.change(input, { target: { value: 'Nội dung thử' } })
    expect(input).toHaveValue('Nội dung thử')
    fireEvent.click(screen.getByRole('button', { name: 'Xóa nội dung thử' }))
    expect(input).toHaveValue('')
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại kho bài tập' }))
    expect(screen.getByLabelText('Tìm bài tập')).toHaveValue('7 cột')
  })
})
