/**
 * @file ChatKeyRotationFlow.test — xoay khoá E2E ngay trong khung chat.
 *
 * Bảo đảm:
 * - Liệt kê đủ cảnh báo mất lịch sử.
 * - Bắt gõ đúng từ xác nhận mới cho đi tiếp.
 * - Gõ đúng → sang bước passphrase.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ROTATION_CONFIRM_WORD } from '../domain/keyRotation'

import { ChatKeyRotationFlow } from './ChatKeyRotationFlow'

vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/features/chat/domain/cryptoClient', () => ({
  bytesToBase64: vi.fn(() => 'x'),
  generateKeypair: vi.fn(),
  getSetupChallenge: vi.fn(),
  postSetup: vi.fn(),
  savePrivateKey: vi.fn(),
}))

describe('ChatKeyRotationFlow', () => {
  it('hiện cảnh báo mất lịch sử và nút xoay bị disable', () => {
    render(<ChatKeyRotationFlow userId="u-1" onDone={vi.fn()} onCancel={vi.fn()} />)

    expect(screen.getByText(/Lịch sử trước thời điểm này sẽ không thể đọc lại/)).toBeTruthy()
    expect(screen.getByTestId('key-rotation-confirm-button')).toBeDisabled()
  })

  it('gõ sai từ xác nhận → vẫn disable', () => {
    render(<ChatKeyRotationFlow userId="u-1" onDone={vi.fn()} onCancel={vi.fn()} />)

    fireEvent.change(screen.getByTestId('key-rotation-confirm-input'), {
      target: { value: 'XOA KHOA!' },
    })
    expect(screen.getByTestId('key-rotation-confirm-button')).toBeDisabled()
  })

  it('gõ đúng từ xác nhận → chuyển sang bước passphrase', () => {
    render(<ChatKeyRotationFlow userId="u-1" onDone={vi.fn()} onCancel={vi.fn()} />)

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
