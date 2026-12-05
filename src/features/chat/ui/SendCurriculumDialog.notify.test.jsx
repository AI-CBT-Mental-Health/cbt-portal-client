import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { notify } from '@/components/ui/notify'

import { SendCurriculumDialog } from './SendCurriculumDialog'

vi.mock('@/components/ui/notify', () => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    promise: vi.fn(),
    dismiss: vi.fn(),
  },
}))

vi.mock('@/stores/authStore', () => ({ useAuthStore: (select) => select({ user: { id: 't1' } }) }))
vi.mock('@/stores/activeThreadStore', () => ({
  useActiveThreadStore: (select) => select({ setActiveThread: vi.fn() }),
}))
vi.mock('@/features/clients/data/useMyClients', () => ({
  useMyClients: () => ({
    clients: [{ id: 'client-001', nickname: 'Bông', uniqueCode: '@bong-a', assignedCounselorId: 't1' }],
  }),
}))
vi.mock('@/features/chat/data/useChatSocket', () => ({
  useChatThreads: () => ({
    threads: [{ id: 'th-1', kind: 'care', clientId: 'client-001', clientAlias: 'Bông' }],
  }),
}))
vi.mock('@/features/chat/data/useSystemEvents', () => ({
  useAddSystemEvent: () => ({ mutateAsync: vi.fn() }),
}))

const apiFetch = vi.fn()
vi.mock('@/core/http/httpClient', () => ({ apiFetch: (...args) => apiFetch(...args) }))

beforeEach(() => {
  vi.clearAllMocks()
  apiFetch.mockResolvedValue({ ok: true })
  HTMLElement.prototype.scrollIntoView = vi.fn()
})

function openDialog() {
  render(
    <MemoryRouter>
      <SendCurriculumDialog course={{ id: 'c1', title: 'CBT' }} onClose={vi.fn()} />
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByRole('combobox'))
  fireEvent.click(screen.getByRole('option', { name: /@bong-a/ }))
}

describe('SendCurriculumDialog — thông báo qua toast SweetAlert2', () => {
  it('báo lỗi gửi qua toast thay vì khối Alert trong hộp thoại', async () => {
    apiFetch.mockRejectedValueOnce(new Error('Không gửi được chương trình'))
    openDialog()

    fireEvent.click(screen.getByRole('button', { name: /Gửi vào chat/i }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không gửi được chương trình/)
    // Không còn khối báo lỗi tự dựng trong dialog.
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('báo thành công qua toast khi gửi vào chat được', async () => {
    openDialog()

    fireEvent.click(screen.getByRole('button', { name: /Gửi vào chat/i }))

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/đã gửi/i)
    expect(notify.error).not.toHaveBeenCalled()
  })
})
