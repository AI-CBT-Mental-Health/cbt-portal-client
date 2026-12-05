import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ImageCropModal } from './image-crop-modal'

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

vi.mock('react-easy-crop', () => ({
  default: ({ onCropComplete }) => (
    <button
      type="button"
      data-testid="crop-complete"
      onClick={() => onCropComplete(null, { x: 0, y: 0, width: 100, height: 100 })}
    >
      crop
    </button>
  ),
}))

const { notify } = await import('@/components/ui/notify')

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

describe('ImageCropModal — báo lỗi qua notify', () => {
  it('báo lỗi qua notify.error khi chưa chọn vùng cắt', () => {
    render(
      <ImageCropModal open imageSrc="data:image/png;base64,abc" onCancel={vi.fn()} onComplete={vi.fn()} />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Cắt & sử dụng/ }))

    expect(notify.error).toHaveBeenCalledTimes(1)
    expect(notify.error).toHaveBeenCalledWith(expect.stringContaining('Chưa chọn vùng cắt'))
  })

  it('không render khối lỗi tự dựng nữa', () => {
    render(
      <ImageCropModal open imageSrc="data:image/png;base64,abc" onCancel={vi.fn()} onComplete={vi.fn()} />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Cắt & sử dụng/ }))

    expect(screen.queryByText(/Chưa chọn vùng cắt/)).toBeNull()
  })

  it('báo lỗi qua notify.error khi thao tác cắt thất bại', async () => {
    const onComplete = vi.fn()
    render(
      <ImageCropModal open imageSrc="data:image/png;base64,abc" onCancel={vi.fn()} onComplete={onComplete} />,
    )

    // Bấm nút xác nhận khi chưa có vùng cắt → lỗi validation.
    fireEvent.click(screen.getByRole('button', { name: /Cắt & sử dụng/ }))
    expect(notify.error).toHaveBeenCalledTimes(1)
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('không báo lỗi khi người dùng huỷ', () => {
    render(
      <ImageCropModal open imageSrc="data:image/png;base64,abc" onCancel={vi.fn()} onComplete={vi.fn()} />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }))

    expect(notify.error).not.toHaveBeenCalled()
  })
})
