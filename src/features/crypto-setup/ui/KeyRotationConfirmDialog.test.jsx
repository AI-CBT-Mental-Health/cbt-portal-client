/**
 * @file KeyRotationConfirmDialog.test — modal xác nhận xoay khoá.
 *
 * Bảo đảm:
 * - Liệt kê đủ các cảnh báo (mất lịch sử cũ).
 * - Bắt buộc gõ đúng từ xác nhận `XOA KHOA` mới cho bấm "Xoay khóa".
 * - Chỉ gọi onConfirm khi đã xác nhận.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ROTATION_CONFIRM_WORD } from '../domain/keyRotation.js'
import { KeyRotationConfirmDialog } from './KeyRotationConfirmDialog.jsx'

describe('KeyRotationConfirmDialog', () => {
  it('hiện đủ cảnh báo mất lịch sử', () => {
    render(<KeyRotationConfirmDialog open onCancel={vi.fn()} onConfirm={vi.fn()} />)

    expect(screen.getByText(/Lịch sử trước thời điểm này sẽ không thể đọc lại/)).toBeTruthy()
    expect(screen.getByTestId('key-rotation-confirm-input')).toBeTruthy()
  })

  it('nút xác nhận bị disable khi chưa gõ từ xác nhận', () => {
    render(<KeyRotationConfirmDialog open onCancel={vi.fn()} onConfirm={vi.fn()} />)

    expect(screen.getByTestId('key-rotation-confirm-button')).toBeDisabled()
  })

  it('gõ sai từ → vẫn disable', () => {
    render(<KeyRotationConfirmDialog open onCancel={vi.fn()} onConfirm={vi.fn()} />)

    fireEvent.change(screen.getByTestId('key-rotation-confirm-input'), {
      target: { value: 'XOA KHOA!' },
    })
    expect(screen.getByTestId('key-rotation-confirm-button')).toBeDisabled()
  })

  it('gõ đúng từ → enable và gọi onConfirm', () => {
    const onConfirm = vi.fn()
    render(<KeyRotationConfirmDialog open onCancel={vi.fn()} onConfirm={onConfirm} />)

    fireEvent.change(screen.getByTestId('key-rotation-confirm-input'), {
      target: { value: ROTATION_CONFIRM_WORD },
    })
    expect(screen.getByTestId('key-rotation-confirm-button')).not.toBeDisabled()

    fireEvent.click(screen.getByTestId('key-rotation-confirm-button'))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('bấm Huỷ → gọi onCancel, KHÔNG gọi onConfirm', () => {
    const onCancel = vi.fn()
    const onConfirm = vi.fn()
    render(<KeyRotationConfirmDialog open onCancel={onCancel} onConfirm={onConfirm} />)

    fireEvent.change(screen.getByTestId('key-rotation-confirm-input'), {
      target: { value: ROTATION_CONFIRM_WORD },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }))

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
