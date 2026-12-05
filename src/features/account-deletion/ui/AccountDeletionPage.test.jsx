import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { notify } from '@/components/ui/notify'

import { AccountDeletionPage } from './AccountDeletionPage'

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

vi.mock('@/stores/authStore', () => {
  // Object bất biến: `useAuthStore` trả về user mới mỗi lần sẽ khiến effect
  // trong AccountDeletionPage chạy lại vô hạn.
  const user = { id: 'u-1' }
  return { useAuthStore: (select) => select({ user }) }
})

const getDeletionStatus = vi.fn()
const requestDeletion = vi.fn()
const confirmDeletion = vi.fn()
const cancelDeletion = vi.fn()

vi.mock('@/features/account-deletion/data/accountApi', () => ({
  getDeletionStatus: (...args) => getDeletionStatus(...args),
  requestDeletion: (...args) => requestDeletion(...args),
  confirmDeletion: (...args) => confirmDeletion(...args),
  cancelDeletion: (...args) => cancelDeletion(...args),
}))

beforeEach(() => {
  vi.clearAllMocks()
  getDeletionStatus.mockResolvedValue({ status: 'none', scheduledDeletionAt: null })
})

describe('AccountDeletionPage — thông báo qua toast SweetAlert2', () => {
  it('báo lỗi tải trạng thái qua toast thay vì khối báo lỗi trong trang', async () => {
    getDeletionStatus.mockRejectedValueOnce(new Error('Không đọc được trạng thái'))
    render(<AccountDeletionPage />)

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không đọc được trạng thái/)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('báo lỗi gửi yêu cầu xóa qua toast', async () => {
    requestDeletion.mockRejectedValueOnce(new Error('Máy chủ từ chối yêu cầu'))
    render(<AccountDeletionPage />)

    await screen.findByRole('button', { name: /Gửi yêu cầu xóa/i })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: /Gửi yêu cầu xóa/i }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Máy chủ từ chối yêu cầu/)
  })

  it('báo lỗi xác nhận qua toast', async () => {
    requestDeletion.mockResolvedValueOnce({ confirmToken: 'tok-1' })
    getDeletionStatus.mockResolvedValueOnce({ status: 'none', scheduledDeletionAt: null })
    confirmDeletion.mockRejectedValueOnce(new Error('Token không hợp lệ'))
    render(<AccountDeletionPage />)

    await screen.findByRole('button', { name: /Gửi yêu cầu xóa/i })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: /Gửi yêu cầu xóa/i }))

    const confirmButton = await screen.findByRole('button', { name: /Xác nhận xóa tài khoản/i })
    fireEvent.click(confirmButton)

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Token không hợp lệ/)
  })

  it('giữ lỗi trường tại ô xác nhận khi chưa tích (không dùng toast)', async () => {
    render(<AccountDeletionPage />)

    await screen.findByRole('button', { name: /Gửi yêu cầu xóa/i })
    fireEvent.click(screen.getByRole('button', { name: /Gửi yêu cầu xóa/i }))

    expect(await screen.findByText(/Vui lòng tích xác nhận/i)).toBeInTheDocument()
    expect(notify.error).not.toHaveBeenCalled()
    expect(requestDeletion).not.toHaveBeenCalled()
  })
})
