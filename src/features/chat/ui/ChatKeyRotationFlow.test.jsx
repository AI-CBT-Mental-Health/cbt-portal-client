/**
 * @file ChatKeyRotationFlow.test — xoay khoá E2E ngay trong khung chat.
 *
 * Bảo đảm:
 * - Liệt kê đủ cảnh báo mất lịch sử.
 * - Bắt gõ đúng từ xác nhận mới cho đi tiếp.
 * - Gõ đúng → sang bước passphrase.
 * - Lỗi hành động (mạng / sinh khoá / lưu vault) đi qua toast SweetAlert2.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ROTATION_CONFIRM_WORD } from '../domain/keyRotation'

import { ChatKeyRotationFlow } from './ChatKeyRotationFlow'

import { notify } from '@/components/ui/notify'


const mocks = vi.hoisted(() => ({
  challenge: vi.fn(),
  generate: vi.fn(),
  post: vi.fn(),
  save: vi.fn(),
}))

vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/features/chat/domain/cryptoClient', () => ({
  bytesToBase64: vi.fn(() => 'x'),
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

function renderFlow() {
  return render(<ChatKeyRotationFlow userId="u-1" onDone={vi.fn()} onCancel={vi.fn()} />)
}

function goToPassphraseStep() {
  fireEvent.change(screen.getByTestId('key-rotation-confirm-input'), {
    target: { value: ROTATION_CONFIRM_WORD },
  })
  fireEvent.click(screen.getByTestId('key-rotation-confirm-button'))
}

function fillPassphrase(pin = '012345', confirm = '012345') {
  fireEvent.change(screen.getByLabelText('Mật khẩu bảo vệ mới'), { target: { value: pin } })
  fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu bảo vệ'), {
    target: { value: confirm },
  })
}

describe('ChatKeyRotationFlow', () => {
  it('hiện cảnh báo mất lịch sử và nút xoay bị disable', () => {
    renderFlow()

    expect(screen.getByText(/Lịch sử trước thời điểm này sẽ không thể đọc lại/)).toBeTruthy()
    expect(screen.getByTestId('key-rotation-confirm-button')).toBeDisabled()
  })

  it('gõ sai từ xác nhận → vẫn disable', () => {
    renderFlow()

    fireEvent.change(screen.getByTestId('key-rotation-confirm-input'), {
      target: { value: 'XOA KHOA!' },
    })
    expect(screen.getByTestId('key-rotation-confirm-button')).toBeDisabled()
  })

  it('gõ đúng từ xác nhận → chuyển sang bước passphrase', () => {
    renderFlow()

    fireEvent.change(screen.getByTestId('key-rotation-confirm-input'), {
      target: { value: ROTATION_CONFIRM_WORD },
    })
    const btn = screen.getByTestId('key-rotation-confirm-button')
    expect(btn).not.toBeDisabled()
    fireEvent.click(btn)

    expect(screen.getByLabelText('Mật khẩu bảo vệ mới')).toBeTruthy()
    expect(screen.getByLabelText('Xác nhận mật khẩu bảo vệ')).toBeTruthy()
  })
})

describe('ChatKeyRotationFlow — thông báo qua toast SweetAlert2', () => {
  it('giữ validate PIN/mật khẩu dạng field inline, không báo qua toast', async () => {
    renderFlow()
    goToPassphraseStep()
    fillPassphrase('12345', '12345')
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('đúng 6 chữ số')
    expect(notify.error).not.toHaveBeenCalled()
    expect(mocks.generate).not.toHaveBeenCalled()
  })

  it('giữ validate mật khẩu không khớp dạng field inline', async () => {
    renderFlow()
    goToPassphraseStep()
    fillPassphrase('012345', '999999')
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('không khớp')
    expect(notify.error).not.toHaveBeenCalled()
    expect(mocks.generate).not.toHaveBeenCalled()
  })

  it('báo lỗi mạng khi hỏi challenge thất bại qua notify.error', async () => {
    mocks.challenge.mockRejectedValue(new Error('Mạng bị ngắt'))
    renderFlow()
    goToPassphraseStep()
    fillPassphrase()
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Mạng bị ngắt/)
    expect(mocks.generate).not.toHaveBeenCalled()
  })

  it('báo lỗi khi máy chủ tắt mã hoá E2E qua notify.error', async () => {
    mocks.challenge.mockResolvedValue({ mode: 'off' })
    renderFlow()
    goToPassphraseStep()
    fillPassphrase()
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/tắt mã hoá E2E/i)
    expect(mocks.generate).not.toHaveBeenCalled()
  })

  it('báo lỗi khi sinh khoá thất bại qua notify.error', async () => {
    mocks.generate.mockRejectedValue(new Error('Không tạo được khoá'))
    renderFlow()
    goToPassphraseStep()
    fillPassphrase()
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không tạo được khoá/)
  })

  it('báo lỗi khi gửi khoá lên máy chủ thất bại qua notify.error', async () => {
    mocks.post.mockRejectedValue(new Error('Máy chủ từ chối'))
    renderFlow()
    goToPassphraseStep()
    fillPassphrase()
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    await screen.findByText('00000000-00000000-00000000-00000000')
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByTestId('chat-key-rotation-save'))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Máy chủ từ chối/)
    expect(screen.queryByTestId('chat-key-rotation-done')).toBeNull()
  })

  it('báo lỗi tải tệp bộ mã khôi phục qua notify.error', async () => {
    const createObjectURL = vi
      .spyOn(URL, 'createObjectURL')
      .mockImplementation(() => {
        throw new Error('Trình duyệt chặn tải tệp')
      })
    renderFlow()
    goToPassphraseStep()
    fillPassphrase()
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    await screen.findByText('00000000-00000000-00000000-00000000')
    fireEvent.click(screen.getByRole('button', { name: 'Tải bộ mã khôi phục (.txt)' }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không tải được tệp/)
    createObjectURL.mockRestore()
  })

  it('báo thành công qua notify.success và hiện trạng thái hoàn tất', async () => {
    renderFlow()
    goToPassphraseStep()
    fillPassphrase()
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    await screen.findByText('00000000-00000000-00000000-00000000')
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByTestId('chat-key-rotation-save'))

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/xoay khoá/i)
    expect(notify.error).not.toHaveBeenCalled()
    expect(await screen.findByTestId('chat-key-rotation-done')).toBeTruthy()
  })
})
