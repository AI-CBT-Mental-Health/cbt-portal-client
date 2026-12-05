import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ChatKeySetupFlow } from './ChatKeySetupFlow'

import { notify } from '@/components/ui/notify'


const mocks = vi.hoisted(() => ({
  challenge: vi.fn(),
  generate: vi.fn(),
  post: vi.fn(),
  save: vi.fn(),
}))
vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/features/chat/domain/cryptoClient', () => ({
  bytesToBase64: () => 'key',
  generateKeypair: mocks.generate,
  getSetupChallenge: mocks.challenge,
  postSetup: mocks.post,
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

beforeEach(() => {
  vi.clearAllMocks()
  mocks.challenge.mockResolvedValue({ mode: 'required' })
  mocks.generate.mockResolvedValue({
    mnemonic:
      'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
    keys: { x25519: {}, ed25519: {} },
    recoveryHash: new Uint8Array(32),
  })
  mocks.post.mockResolvedValue({ keyId: 'key-1' })
})

function fillPin(value = '012345', confirm = '012345') {
  fireEvent.change(screen.getByLabelText('Mã PIN 6 chữ số'), { target: { value } })
  fireEvent.change(screen.getByLabelText('Nhập lại mã PIN'), { target: { value: confirm } })
}

describe('ChatKeySetupFlow', () => {
  it('rejects invalid PIN without creating a key', async () => {
    render(<ChatKeySetupFlow userId="u1" />)
    fireEvent.change(screen.getByLabelText('Mã PIN 6 chữ số'), { target: { value: 'abc123' } })
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))
    expect(await screen.findByRole('alert')).toHaveTextContent('đúng 6 chữ số')
    expect(mocks.generate).not.toHaveBeenCalled()
  })

  it('accepts a pasted PIN and keeps only six digits in the OTP-style control', () => {
    render(<ChatKeySetupFlow userId="u1" />)
    const pin = screen.getByLabelText('Mã PIN 6 chữ số')
    fireEvent.change(pin, { target: { value: '01a234567' } })
    expect(pin).toHaveValue('012345')
    expect(pin).toHaveAttribute('inputmode', 'numeric')
    expect(pin).toHaveAttribute('type', 'password')
    fireEvent.change(pin, { target: { value: '01234' } })
    expect(pin).toHaveValue('01234')
  })

  it('rejects a mismatched PIN confirmation before generating keys', async () => {
    render(<ChatKeySetupFlow userId="u1" />)
    fireEvent.change(screen.getByLabelText('Mã PIN 6 chữ số'), { target: { value: '012345' } })
    fireEvent.change(screen.getByLabelText('Nhập lại mã PIN'), { target: { value: '012346' } })
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))
    expect(await screen.findByRole('alert')).toHaveTextContent('không khớp')
    expect(mocks.generate).not.toHaveBeenCalled()
  })

  it('confirms the six digit PIN, generates recovery characters and finishes after backup confirmation', async () => {
    render(<ChatKeySetupFlow userId="u1" />)
    fireEvent.change(screen.getByLabelText('Mã PIN 6 chữ số'), { target: { value: '012345' } })
    fireEvent.change(screen.getByLabelText('Nhập lại mã PIN'), { target: { value: '012345' } })
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))
    expect(await screen.findByText('00000000-00000000-00000000-00000000')).toBeTruthy()
    expect(mocks.generate).toHaveBeenCalledWith('012345')
    expect(screen.getByRole('button', { name: 'Tải bộ mã khôi phục (.txt)' })).toBeTruthy()
    expect(screen.getByTestId('chat-key-setup-finish')).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByTestId('chat-key-setup-finish'))
    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith('u1', expect.anything(), 'key-1', '012345'),
    )
  })
})

describe('ChatKeySetupFlow — thông báo qua toast SweetAlert2', () => {
  it('báo lỗi mạng khi hỏi challenge thất bại qua notify.error', async () => {
    mocks.challenge.mockRejectedValue(new Error('Mạng bị ngắt'))
    render(<ChatKeySetupFlow userId="u1" />)
    fillPin()
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Mạng bị ngắt/)
    expect(mocks.generate).not.toHaveBeenCalled()
  })

  it('báo lỗi khi máy chủ tắt mã hoá E2E qua notify.error', async () => {
    mocks.challenge.mockResolvedValue({ mode: 'off' })
    render(<ChatKeySetupFlow userId="u1" />)
    fillPin()
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/tắt mã hoá E2E/i)
    expect(mocks.generate).not.toHaveBeenCalled()
  })

  it('báo lỗi khi gửi khoá lên máy chủ thất bại qua notify.error', async () => {
    mocks.post.mockRejectedValue(new Error('Máy chủ từ chối'))
    render(<ChatKeySetupFlow userId="u1" />)
    fillPin()
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))
    await screen.findByText('00000000-00000000-00000000-00000000')
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByTestId('chat-key-setup-finish'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Máy chủ từ chối/)
    expect(screen.queryByTestId('chat-key-setup-done')).toBeNull()
  })

  it('báo lỗi tải tệp bộ mã khôi phục qua notify.error', async () => {
    const createObjectURL = vi
      .spyOn(URL, 'createObjectURL')
      .mockImplementation(() => {
        throw new Error('Trình duyệt chặn tải tệp')
      })
    render(<ChatKeySetupFlow userId="u1" />)
    fillPin()
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))
    await screen.findByText('00000000-00000000-00000000-00000000')
    fireEvent.click(screen.getByRole('button', { name: 'Tải bộ mã khôi phục (.txt)' }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không tải được tệp/)
    createObjectURL.mockRestore()
  })

  it('báo thành công qua notify.success và hiện trạng thái hoàn tất', async () => {
    render(<ChatKeySetupFlow userId="u1" />)
    fillPin()
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))
    await screen.findByText('00000000-00000000-00000000-00000000')
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByTestId('chat-key-setup-finish'))

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/thiết lập/i)
    expect(notify.error).not.toHaveBeenCalled()
    expect(await screen.findByTestId('chat-key-setup-done')).toBeTruthy()
  })

  it('giữ validate PIN dạng field inline, không báo qua toast', async () => {
    render(<ChatKeySetupFlow userId="u1" />)
    fillPin('01234', '01234')
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))

    expect(await screen.findByRole('alert')).toHaveTextContent('đúng 6 chữ số')
    expect(notify.error).not.toHaveBeenCalled()
    expect(notify.success).not.toHaveBeenCalled()
  })
})
