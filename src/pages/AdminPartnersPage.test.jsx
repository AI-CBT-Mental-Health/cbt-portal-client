import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AdminPartnersPage } from './AdminPartnersPage'

/**
 * Test hồi quy: hành động xoá đối tác phải đi qua hộp thoại xác nhận (Radix
 * Dialog), không phải `window.confirm` của trình duyệt.
 */

const PARTNERS = [
  { id: 'p-1', name: 'Bộ Y tế', type: 'government', logo: '', url: '' },
  { id: 'p-2', name: 'WHO', type: 'international', logo: '', url: '' },
]

const mutateAsync = vi.fn(() => Promise.resolve())
const bulkMutateAsync = vi.fn(() => Promise.resolve())

vi.mock('@/features/content/data/useContentAdmin', () => ({
  useContentAdmin: () => ({
    useList: () => ({ data: { items: PARTNERS, total: PARTNERS.length }, isLoading: false }),
    useCreate: () => ({ mutateAsync: vi.fn(), isPending: false }),
    useUpdate: () => ({ mutateAsync: vi.fn(), isPending: false }),
    useRemove: () => ({ mutateAsync, isPending: false }),
    useBulkRemove: () => ({ mutateAsync: bulkMutateAsync, isPending: false }),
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

describe('AdminPartnersPage — xác nhận xoá đối tác qua Dialog', () => {
  beforeEach(() => {
    mutateAsync.mockClear()
  })

  function renderPage() {
    render(
      <MemoryRouter>
        <AdminPartnersPage />
      </MemoryRouter>,
    )
  }

  it('bấm Xoá → mở hộp thoại có chứa tên đối tác', () => {
    renderPage()

    fireEvent.click(screen.getAllByRole('button', { name: 'Xoá' })[0])

    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(dialog.textContent).toContain('Bộ Y tế')
    expect(dialog.textContent).not.toContain('WHO')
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
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xoá đối tác' }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(mutateAsync).toHaveBeenCalledWith({ id: 'p-1' })
  })
})
