import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AdminLibraryPage } from './AdminLibraryPage'

/**
 * Test hồi quy cho Defect 1 — nút "Xoá" trong thư viện admin.
 *
 * Trước đây `ConfirmAction` render inline ở đáy trang (sau `ScrollView`) nên
 * người dùng không thấy nút xác nhận → không có request DELETE nào được gửi.
 * Nay `ConfirmAction` là modal (Radix Dialog) nên luôn nhìn thấy được.
 */

const HANDOUTS = [
  {
    id: 'h-001',
    title: 'Thought Record mẫu',
    source: 'Therapist Guide A.1',
    category: 'thought_record',
    format: 'pdf',
    fileUrl: 'https://example.test/h-001.pdf',
    fileName: 'h-001.pdf',
    curricula: [],
  },
]

const mutateAsync = vi.fn(() => Promise.resolve())
const invalidateQueries = vi.fn()

vi.mock('@/features/handouts/data/useHandouts', () => ({
  useHandouts: () => ({ data: { handouts: HANDOUTS } }),
  useCreateHandout: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateHandout: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteHandout: () => ({ mutateAsync, isPending: false }),
}))

vi.mock('@/components/ui/notify', () => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual('@tanstack/react-query')
  return {
    ...actual,
    useQueryClient: () => ({ invalidateQueries }),
  }
})

describe('AdminLibraryPage — xác nhận xoá handout', () => {
  beforeEach(() => {
    mutateAsync.mockClear()
    invalidateQueries.mockClear()
  })

  function renderPage() {
    render(
      <MemoryRouter>
        <AdminLibraryPage />
      </MemoryRouter>,
    )
  }

  it('mở menu thao tác → bấm Xoá → hiện modal xác nhận', async () => {
    renderPage()

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Thao tác với Thought Record mẫu' }), {
      button: 0,
      ctrlKey: false,
    })
    const deleteItem = await screen.findByRole('menuitem', { name: /Xoá/ })
    fireEvent.click(deleteItem)

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toBeTruthy()
    expect(dialog.textContent).toContain('Xoá handout')
    expect(dialog.textContent).toContain('Thought Record mẫu')
    expect(screen.getByRole('button', { name: 'Xoá khỏi thư viện' })).toBeTruthy()
  })

  it('bấm nút xác nhận trong modal → gọi delete handler đúng 1 lần', async () => {
    renderPage()

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Thao tác với Thought Record mẫu' }), {
      button: 0,
      ctrlKey: false,
    })
    fireEvent.click(await screen.findByRole('menuitem', { name: /Xoá/ }))

    fireEvent.click(await screen.findByRole('button', { name: 'Xoá khỏi thư viện' }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(mutateAsync).toHaveBeenCalledWith({ id: 'h-001' })
  })
})
