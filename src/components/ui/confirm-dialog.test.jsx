import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ConfirmDialog } from './confirm-dialog'

/**
 * Test cho `ConfirmDialog` — hộp thoại xác nhận dùng chung.
 *
 * Mục tiêu: bảo đảm mọi hành động phá huỷ trong app đều đi qua một loại
 * modal thật (Radix Dialog) chứ không phải `window.confirm`.
 */

function renderDialog(props = {}) {
  return render(
    <ConfirmDialog
      open
      onCancel={vi.fn()}
      onConfirm={vi.fn()}
      confirmLabel="Xoá FAQ"
      prompt='Xoá câu hỏi "CBT là gì?"'
      hint="Câu hỏi sẽ bị gỡ khỏi landing page."
      {...props}
    />,
  )
}

describe('ConfirmDialog — nội dung', () => {
  it('render tiêu đề, prompt và hint', () => {
    renderDialog()

    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(dialog.textContent).toContain('Xoá câu hỏi "CBT là gì?"')
    expect(dialog.textContent).toContain('Câu hỏi sẽ bị gỡ khỏi landing page.')
    expect(screen.getByRole('button', { name: 'Xoá FAQ' })).toBeInTheDocument()
  })

  it('dùng `title` làm tiêu đề và hiện prompt ở thân hộp thoại', () => {
    renderDialog({ title: 'Xoá FAQ' })

    const dialog = screen.getByRole('dialog')
    expect(dialog.textContent).toContain('Xoá FAQ')
    expect(dialog.textContent).toContain('Xoá câu hỏi "CBT là gì?"')
  })

  it('luôn có DialogTitle (fallback về prompt) và aria-describedby trỏ tới mô tả', () => {
    renderDialog({ title: undefined })

    const dialog = screen.getByRole('dialog')
    const title = screen.getByText('Xoá câu hỏi "CBT là gì?"')
    expect(title).toBeInTheDocument()
    expect(dialog.getAttribute('aria-describedby')).toBeTruthy()
  })
})

describe('ConfirmDialog — hành vi nút', () => {
  it('bấm nút xác nhận → gọi onConfirm', () => {
    const onConfirm = vi.fn()
    renderDialog({ onConfirm })

    fireEvent.click(screen.getByRole('button', { name: 'Xoá FAQ' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('bấm Huỷ → gọi onCancel và KHÔNG gọi onConfirm', () => {
    const onCancel = vi.fn()
    const onConfirm = vi.fn()
    renderDialog({ onCancel, onConfirm })

    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })
})

describe('ConfirmDialog — trạng thái pending', () => {
  it('disable cả hai nút khi đang gọi API', () => {
    renderDialog({ pending: true })

    expect(screen.getByRole('button', { name: 'Huỷ' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Đang xử lý…' })).toBeDisabled()
  })

  it('Escape không đóng hộp thoại khi đang pending', () => {
    const onCancel = vi.fn()
    renderDialog({ pending: true, onCancel })

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onCancel).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('click overlay không đóng hộp thoại khi đang pending', () => {
    const onCancel = vi.fn()
    renderDialog({ pending: true, onCancel })

    // Overlay của Radix nằm ngoài content — bấm vào nó sẽ kích hoạt
    // `onPointerDownOutside`, bị chặn khi pending.
    const overlay = document.querySelector('[data-radix-dialog-overlay], .fixed.inset-0')
    if (overlay) {
      fireEvent.pointerDown(overlay)
      fireEvent.mouseDown(overlay)
      fireEvent.click(overlay)
    }
    expect(onCancel).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('Escape đóng được hộp thoại khi không pending', () => {
    const onCancel = vi.fn()
    renderDialog({ onCancel })

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
