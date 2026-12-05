import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ChatKeyRecoveryFlow } from './ChatKeyRecoveryFlow'

import { notify } from '@/components/ui/notify'


const mocks = vi.hoisted(() => ({ recover: vi.fn(), post: vi.fn(), save: vi.fn() }))
vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/features/chat/domain/cryptoClient', () => ({
  bytesToBase64: () => 'key',
  recoverKeypair: mocks.recover,
  postRecovery: mocks.post,
  savePrivateKey: mocks.save,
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

const VALID_CODE = '00000000-00000000-00000000-00000000'

beforeEach(() => {
  vi.clearAllMocks()
})

function fillRecoveryForm(code = VALID_CODE) {
  fireEvent.change(screen.getByLabelText('Bộ mã khôi phục'), { target: { value: code } })
  fireEvent.change(screen.getByLabelText('PIN 6 số hoặc mật khẩu cũ'), {
    target: { value: '012345' },
  })
}

describe('recovery file upload', () => {
  it('reads a local text file and restores with the original PIN', async () => {
    mocks.recover.mockResolvedValue({ keys: { x25519: {} }, recoveryHash: new Uint8Array(32) })
    mocks.post.mockResolvedValue({ keyId: 'restored' })
    render(<ChatKeyRecoveryFlow userId="user1" />)
    const file = new File([], 'backup.txt', { type: 'text/plain' })
    file.text = async () => 'CBT-E2E-RECOVERY-V1\n00000000-00000000-00000000-00000000\n'
    fireEvent.change(screen.getByLabelText('Tệp bộ mã khôi phục (.txt)'), {
      target: { files: [file] },
    })
    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/Đã nhận bộ mã khôi phục/)
    fireEvent.change(screen.getByLabelText('PIN 6 số hoặc mật khẩu cũ'), {
      target: { value: '012345' },
    })
    fireEvent.click(screen.getByTestId('chat-key-recovery-submit'))
    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith('user1', expect.anything(), 'restored', '012345'),
    )
    expect(mocks.recover).toHaveBeenCalledWith(
      'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
      '012345',
    )
  })

  it('rejects invalid files before recovery', async () => {
    render(<ChatKeyRecoveryFlow userId="user1" />)
    fireEvent.change(screen.getByLabelText('Tệp bộ mã khôi phục (.txt)'), {
      target: { files: [new File(['invalid'], 'backup.exe')] },
    })
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toContain('Chọn tệp .txt')
    expect(screen.getByTestId('chat-key-recovery-submit')).toBeDisabled()
  })
})

describe('ChatKeyRecoveryFlow — thông báo qua toast SweetAlert2', () => {
  it('báo lỗi đọc tệp qua notify.error, không dựng khối alert trong flow', async () => {
    render(<ChatKeyRecoveryFlow userId="user1" />)
    fireEvent.change(screen.getByLabelText('Tệp bộ mã khôi phục (.txt)'), {
      target: { files: [new File(['invalid'], 'backup.exe')] },
    })

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Chọn tệp \.txt/)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('báo lỗi bộ mã không hợp lệ qua notify.error', async () => {
    render(<ChatKeyRecoveryFlow userId="user1" />)
    fillRecoveryForm('khong-phai-ma-hop-le')
    fireEvent.click(screen.getByTestId('chat-key-recovery-submit'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/bộ mã khôi phục hợp lệ/i)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('báo lỗi khôi phục qua notify.error khi không giải mã được bộ mã', async () => {
    mocks.recover.mockRejectedValue(new Error('Bộ mã không hợp lệ'))
    render(<ChatKeyRecoveryFlow userId="user1" />)
    fillRecoveryForm()
    fireEvent.click(screen.getByTestId('chat-key-recovery-submit'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Bộ mã không hợp lệ/)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('báo lỗi qua notify.error khi không lưu được khoá vào vault', async () => {
    mocks.recover.mockResolvedValue({ keys: { x25519: {} }, recoveryHash: new Uint8Array(32) })
    mocks.post.mockResolvedValue({ keyId: 'restored' })
    mocks.save.mockRejectedValue(new Error('Không ghi được vault'))
    render(<ChatKeyRecoveryFlow userId="user1" />)
    fillRecoveryForm()
    fireEvent.click(screen.getByTestId('chat-key-recovery-submit'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không ghi được vault/)
    expect(screen.queryByTestId('chat-key-recovery-done')).toBeNull()
  })

  it('báo thành công qua notify.success và hiện trạng thái hoàn tất', async () => {
    mocks.recover.mockResolvedValue({ keys: { x25519: {} }, recoveryHash: new Uint8Array(32) })
    mocks.post.mockResolvedValue({ keyId: 'restored' })
    mocks.save.mockResolvedValue(undefined)
    render(<ChatKeyRecoveryFlow userId="user1" />)
    fillRecoveryForm()
    fireEvent.click(screen.getByTestId('chat-key-recovery-submit'))

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/khôi phục/i)
    expect(notify.error).not.toHaveBeenCalled()
    expect(await screen.findByTestId('chat-key-recovery-done')).toBeTruthy()
  })
})
