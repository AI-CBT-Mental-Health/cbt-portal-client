import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientMyRequestsPage } from './ClientMyRequestsPage'

/**
 * Test hồi quy: hành động phá huỷ của client (huỷ yêu cầu, ngắt kết nối,
 * từ chối đề xuất) phải đi qua hộp thoại xác nhận (Radix Dialog), không phải
 * `window.confirm` của trình duyệt.
 */

const REQUESTS = [
  {
    id: 'r-1',
    status: 'pending',
    counselorId: 't-001',
    counselorName: 'TS. L**** A**',
    createdAt: '2026-10-24T08:28:00.000Z',
    origin: 'client',
  },
]

const cancelMutateAsync = vi.fn(() => Promise.resolve())
const rejectMutateAsync = vi.fn(() => Promise.resolve())
const terminateMutateAsync = vi.fn(() => Promise.resolve())

vi.mock('@/features/connection-requests/data/useConnectionRequests', () => ({
  filterPending: (list) => list.filter((r) => r?.status === 'pending'),
  useMyConnectionRequests: () => ({
    data: { requests: REQUESTS },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCancelConnectionRequest: () => ({
    mutateAsync: cancelMutateAsync,
    isPending: false,
    variables: null,
  }),
  useTerminateConnectionRequest: () => ({
    mutateAsync: terminateMutateAsync,
    isPending: false,
    variables: null,
  }),
  useClientAcceptSuggestion: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
    variables: null,
  }),
  useClientRejectSuggestion: () => ({
    mutateAsync: rejectMutateAsync,
    isPending: false,
    variables: null,
  }),
}))

vi.mock('@/features/chat/data/useChatSocket', () => ({
  useCreateThread: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCreateSupervisionThread: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))

vi.mock('@/stores/activeThreadStore', () => ({
  useActiveThreadStore: () => ({ setActiveThread: vi.fn() }),
}))

vi.mock('@/app/providers/toastStore', () => ({
  useToastStore: () => ({ push: vi.fn() }),
}))

describe('ClientMyRequestsPage — xác nhận huỷ yêu cầu qua Dialog', () => {
  beforeEach(() => {
    cancelMutateAsync.mockClear()
    rejectMutateAsync.mockClear()
    terminateMutateAsync.mockClear()
  })

  function renderPage() {
    render(
      <MemoryRouter>
        <ClientMyRequestsPage />
      </MemoryRouter>,
    )
  }

  it('bấm Huỷ → mở hộp thoại xác nhận', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }))

    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(dialog.textContent).toContain('Bạn có chắc muốn huỷ yêu cầu kết nối này?')
  })

  it('bấm Huỷ trong hộp thoại → KHÔNG gọi mutation huỷ yêu cầu', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Huỷ' }))

    expect(cancelMutateAsync).not.toHaveBeenCalled()
  })

  it('bấm "Huỷ yêu cầu" trong hộp thoại → mutation chỉ chạy sau khi xác nhận', async () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }))
    expect(cancelMutateAsync).not.toHaveBeenCalled()

    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Huỷ yêu cầu' }))

    await waitFor(() => expect(cancelMutateAsync).toHaveBeenCalledTimes(1))
    expect(cancelMutateAsync).toHaveBeenCalledWith({ id: 'r-1' })
  })
})
