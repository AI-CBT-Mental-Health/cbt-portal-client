/**
 * @file ChatUnlockGate.test — cổng chặn gửi tin khi vault E2E đang khoá.
 *
 * Bảo đảm:
 * - Mở khoá thành công → gọi `onUnlocked`.
 * - Sai mật khẩu → báo lỗi qua toast SweetAlert2 (không dựng khối alert tại chỗ).
 * - Vault bản ghi cũ → migrate rồi mở khoá.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ChatUnlockGate } from './ChatUnlockGate'

import { notify } from '@/components/ui/notify'

const mocks = vi.hoisted(() => ({ unlock: vi.fn(), migrate: vi.fn() }))

vi.mock('@/features/chat/domain/keyVault', () => ({
  migrateLegacyVault: mocks.migrate,
  unlockVault: mocks.unlock,
}))
vi.mock('./ChatKeyRecoveryFlow', () => ({
  ChatKeyRecoveryFlow: () => <div data-testid="mock-recovery" />,
}))
vi.mock('./ChatKeyRotationFlow', () => ({
  ChatKeyRotationFlow: () => <div data-testid="mock-rotation" />,
}))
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

beforeEach(() => {
  vi.clearAllMocks()
})

function codedError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

describe('ChatUnlockGate', () => {
  it('shows recovery instead of a PIN-only unlock when this browser has no vault', () => {
    render(<ChatUnlockGate userId="u-1" missingLocalVault onUnlocked={vi.fn()} />)

    expect(screen.getByText('Trình duyệt này chưa có khóa mã hóa')).toBeTruthy()
    expect(screen.queryByTestId('chat-unlock-input')).toBeNull()
    expect(screen.getByTestId('mock-recovery')).toBeTruthy()
    expect(screen.getByText(/Chỉ nhập PIN không thể khôi phục khóa/)).toBeTruthy()
    expect(mocks.unlock).not.toHaveBeenCalled()
  })

  it('switches to recovery if the local vault disappears before unlock', async () => {
    mocks.unlock.mockRejectedValue(codedError('VAULT_NOT_FOUND', 'Không tìm thấy vault'))
    const onUnlocked = vi.fn()
    render(<ChatUnlockGate userId="u-1" onUnlocked={onUnlocked} />)
    fireEvent.change(screen.getByTestId('chat-unlock-input'), { target: { value: '012345' } })
    fireEvent.click(screen.getByTestId('chat-unlock-submit'))

    expect(await screen.findByTestId('mock-recovery')).toBeTruthy()
    expect(screen.queryByTestId('chat-unlock-input')).toBeNull()
    expect(notify.error).not.toHaveBeenCalled()
    expect(onUnlocked).not.toHaveBeenCalled()
  })

  it('mở khoá thành công → gọi onUnlocked', async () => {
    mocks.unlock.mockResolvedValue(undefined)
    const onUnlocked = vi.fn()
    render(<ChatUnlockGate userId="u-1" onUnlocked={onUnlocked} />)

    fireEvent.change(screen.getByTestId('chat-unlock-input'), { target: { value: '012345' } })
    fireEvent.click(screen.getByTestId('chat-unlock-submit'))

    await waitFor(() => expect(onUnlocked).toHaveBeenCalledTimes(1))
    expect(notify.error).not.toHaveBeenCalled()
  })

  it('báo lỗi sai mật khẩu qua notify.error, không dựng khối alert tại chỗ', async () => {
    mocks.unlock.mockRejectedValue(codedError('WRONG_PASSPHRASE', 'Sai PIN'))
    render(<ChatUnlockGate userId="u-1" onUnlocked={vi.fn()} />)

    fireEvent.change(screen.getByTestId('chat-unlock-input'), { target: { value: '000000' } })
    fireEvent.click(screen.getByTestId('chat-unlock-submit'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Mật khẩu bảo vệ không đúng/)
    expect(screen.queryByTestId('chat-unlock-error')).toBeNull()
  })

  it('báo lỗi chung qua notify.error khi mở khoá lỗi không rõ nguyên nhân', async () => {
    mocks.unlock.mockRejectedValue(new Error('IndexedDB hỏng'))
    render(<ChatUnlockGate userId="u-1" onUnlocked={vi.fn()} />)

    fireEvent.change(screen.getByTestId('chat-unlock-input'), { target: { value: '000000' } })
    fireEvent.click(screen.getByTestId('chat-unlock-submit'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/IndexedDB hỏng/)
  })

  it('migrate vault bản ghi cũ rồi mở khoá lại', async () => {
    mocks.unlock
      .mockRejectedValueOnce(codedError('VAULT_LEGACY', 'Vault chưa được mã hoá'))
      .mockResolvedValueOnce(undefined)
    mocks.migrate.mockResolvedValue(undefined)
    const onUnlocked = vi.fn()
    render(<ChatUnlockGate userId="u-1" onUnlocked={onUnlocked} />)

    fireEvent.change(screen.getByTestId('chat-unlock-input'), { target: { value: '012345' } })
    fireEvent.click(screen.getByTestId('chat-unlock-submit'))

    await waitFor(() => expect(onUnlocked).toHaveBeenCalledTimes(1))
    expect(mocks.migrate).toHaveBeenCalledWith('u-1', '012345')
    expect(notify.error).not.toHaveBeenCalled()
  })

  it('báo lỗi qua notify.error khi migrate vault bản ghi cũ thất bại', async () => {
    mocks.unlock.mockRejectedValue(codedError('VAULT_LEGACY', 'Vault chưa được mã hoá'))
    mocks.migrate.mockRejectedValue(new Error('Không migrate được vault'))
    render(<ChatUnlockGate userId="u-1" onUnlocked={vi.fn()} />)

    fireEvent.change(screen.getByTestId('chat-unlock-input'), { target: { value: '012345' } })
    fireEvent.click(screen.getByTestId('chat-unlock-submit'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không migrate được vault/)
  })

  it('giữ validate mật khẩu rỗng dạng field inline, không báo qua toast', async () => {
    render(<ChatUnlockGate userId="u-1" onUnlocked={vi.fn()} />)

    fireEvent.click(screen.getByTestId('chat-unlock-submit'))

    expect(await screen.findByTestId('chat-unlock-error')).toHaveTextContent(
      'Vui lòng nhập mật khẩu mã hoá',
    )
    expect(notify.error).not.toHaveBeenCalled()
    expect(mocks.unlock).not.toHaveBeenCalled()
  })

  it('mở khoá xong vẫn hiện các lựa chọn khôi phục khoá', () => {
    render(<ChatUnlockGate userId="u-1" onUnlocked={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: /Quên PIN/i }))

    expect(screen.getByRole('button', { name: /Dùng bộ mã khôi phục/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Tạo khóa và PIN mới/ })).toBeTruthy()
  })
})
