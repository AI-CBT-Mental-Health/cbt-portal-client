/**
 * @file ChatKeySetupFlow.test — thiết lập khoá E2E lần đầu trong khung chat.
 *
 * Bảo đảm:
 * - Bắt passphrase >= 8 ký tự và phải khớp xác nhận.
 * - Sai passphrase → hiện lỗi, không gọi API.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ChatKeySetupFlow } from './ChatKeySetupFlow'

const getSetupChallenge = vi.fn()
const generateKeypair = vi.fn()

vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/features/chat/domain/cryptoClient', () => ({
  bytesToBase64: vi.fn(() => 'x'),
  generateKeypair: (...args) => generateKeypair(...args),
  getSetupChallenge: (...args) => getSetupChallenge(...args),
  postSetup: vi.fn(),
  savePrivateKey: vi.fn(),
}))

describe('ChatKeySetupFlow', () => {
  it('passphrase quá ngắn → báo lỗi, không gọi server', async () => {
    render(<ChatKeySetupFlow userId="u-1" onDone={vi.fn()} />)

    fireEvent.change(screen.getByTestId('chat-key-setup-passphrase'), {
      target: { value: 'short' },
    })
    fireEvent.change(screen.getByTestId('chat-key-setup-passphrase-confirm'), {
      target: { value: 'short' },
    })
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('ít nhất 8 ký tự'))
    expect(getSetupChallenge).not.toHaveBeenCalled()
    expect(generateKeypair).not.toHaveBeenCalled()
  })

  it('xác nhận không khớp → báo lỗi', async () => {
    render(<ChatKeySetupFlow userId="u-1" onDone={vi.fn()} />)

    fireEvent.change(screen.getByTestId('chat-key-setup-passphrase'), {
      target: { value: 'mat-khau-1' },
    })
    fireEvent.change(screen.getByTestId('chat-key-setup-passphrase-confirm'), {
      target: { value: 'mat-khau-2' },
    })
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('không khớp'))
    expect(getSetupChallenge).not.toHaveBeenCalled()
  })

  it('server tắt mã hoá → báo lỗi rõ ràng, không sinh khoá', async () => {
    getSetupChallenge.mockResolvedValue({ mode: 'off' })

    render(<ChatKeySetupFlow userId="u-1" onDone={vi.fn()} />)

    fireEvent.change(screen.getByTestId('chat-key-setup-passphrase'), {
      target: { value: 'mat-khau-1' },
    })
    fireEvent.change(screen.getByTestId('chat-key-setup-passphrase-confirm'), {
      target: { value: 'mat-khau-1' },
    })
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('Máy chủ đang tắt mã hoá E2E'),
    )
    expect(generateKeypair).not.toHaveBeenCalled()
  })
})
