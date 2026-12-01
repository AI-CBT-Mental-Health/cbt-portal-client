import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AdminFaqPage } from './AdminFaqPage'

/**
 * Test hồi quy: hành động xoá FAQ phải đi qua hộp thoại xác nhận (Radix
 * Dialog), không phải `window.confirm` của trình duyệt.
 */

const FAQS = [
  {
    id: 'faq-1',
    question: 'CBT khác với tư vấn tâm lý thế nào?',
    answer: 'CBT là hướng tiếp cận nhận thức – hành vi.',
  },
  {
    id: 'faq-2',
    question: 'Một buổi trị liệu kéo dài bao lâu?',
    answer: 'Khoảng 50 phút.',
  },
]

const mutateAsync = vi.fn(() => Promise.resolve())
const bulkMutateAsync = vi.fn(() => Promise.resolve())

vi.mock('@/features/content/data/useContentAdmin', () => ({
  useContentAdmin: () => ({
    useList: () => ({ data: { items: FAQS, total: FAQS.length }, isLoading: false }),
    useCreate: () => ({ mutateAsync: vi.fn(), isPending: false }),
    useUpdate: () => ({ mutateAsync: vi.fn(), isPending: false }),
    useRemove: () => ({ mutateAsync, isPending: false }),
    useBulkRemove: () => ({ mutateAsync: bulkMutateAsync, isPending: false }),
    useReorder: () => ({ mutateAsync: vi.fn(), isPending: false }),
  }),
}))

vi.mock('@/components/ui/notify', () => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

describe('AdminFaqPage — xác nhận xoá FAQ qua Dialog', () => {
  beforeEach(() => {
    mutateAsync.mockClear()
  })

  function renderPage() {
    render(
      <MemoryRouter>
        <AdminFaqPage />
      </MemoryRouter>,
    )
  }

  it('bấm Xoá → mở hộp thoại có chứa câu hỏi cần xoá', () => {
    renderPage()

    fireEvent.click(screen.getAllByRole('button', { name: 'Xoá' })[0])

    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(dialog.textContent).toContain('CBT khác với tư vấn tâm lý thế nào?')
    expect(dialog.textContent).not.toContain('Một buổi trị liệu kéo dài bao lâu?')
  })

  it('bấm Huỷ trong hộp thoại → KHÔNG gọi mutation xoá', () => {
    renderPage()

    fireEvent.click(screen.getAllByRole('button', { name: 'Xoá' })[0])
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Huỷ' }))

    expect(mutateAsync).not.toHaveBeenCalled()
  })

  it('bấm Xoá trong hộp thoại → mutation xoá chỉ chạy sau khi xác nhận', async () => {
    renderPage()

    fireEvent.click(screen.getAllByRole('button', { name: 'Xoá' })[0])
    expect(mutateAsync).not.toHaveBeenCalled()

    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xoá FAQ' }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(mutateAsync).toHaveBeenCalledWith({ id: 'faq-1' })
  })
})

describe('AdminFaqPage — xoá hàng loạt', () => {
  beforeEach(() => {
    mutateAsync.mockClear()
    bulkMutateAsync.mockClear()
  })

  function renderPage() {
    render(
      <MemoryRouter>
        <AdminFaqPage />
      </MemoryRouter>,
    )
  }

  it('hiển thị thanh chọn tất cả với tổng số câu hỏi', () => {
    renderPage()
    expect(screen.getByText('Đã chọn 0 / 2 câu hỏi')).toBeInTheDocument()
  })

  it('chọn tất cả rồi xoá → gửi 1 request với danh sách id', async () => {
    renderPage()

    fireEvent.click(screen.getByRole('checkbox', { name: 'Chọn tất cả' }))
    expect(screen.getByText('Đã chọn 2 / 2 câu hỏi')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Xoá 2 câu hỏi' }))

    const dialog = screen.getByRole('dialog')
    expect(dialog.textContent).toContain('Xoá 2 câu hỏi đã chọn?')

    fireEvent.click(within(dialog).getByRole('button', { name: 'Xoá 2 câu hỏi' }))

    await waitFor(() => expect(bulkMutateAsync).toHaveBeenCalledTimes(1))
    expect(bulkMutateAsync).toHaveBeenCalledWith({ ids: ['faq-1', 'faq-2'] })
  })

  it('chọn một câu hỏi rồi xoá → chỉ gửi id đó', async () => {
    renderPage()

    fireEvent.click(screen.getByRole('checkbox', { name: /Chọn câu hỏi: CBT khác/ }))
    expect(screen.getByText('Đã chọn 1 / 2 câu hỏi')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Xoá 1 câu hỏi' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xoá 1 câu hỏi' }))

    await waitFor(() => expect(bulkMutateAsync).toHaveBeenCalledTimes(1))
    expect(bulkMutateAsync).toHaveBeenCalledWith({ ids: ['faq-1'] })
  })

  it('huỷ hộp thoại → không gọi mutation xoá hàng loạt', () => {
    renderPage()

    fireEvent.click(screen.getByRole('checkbox', { name: 'Chọn tất cả' }))
    fireEvent.click(screen.getByRole('button', { name: 'Xoá 2 câu hỏi' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Huỷ' }))

    expect(bulkMutateAsync).not.toHaveBeenCalled()
  })
})
