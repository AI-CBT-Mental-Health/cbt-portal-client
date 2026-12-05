import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FileUpload } from './file-upload'

const upload = vi.hoisted(() => vi.fn(async (file) => ({ publicId: file.name, url: `https://example.org/${file.name}` })))
const uploadState = vi.hoisted(() => ({ status: 'idle', progress: 0, error: null }))

vi.mock('@/core/uploads/useFileUpload', () => ({
  useFileUpload: () => ({ upload, status: uploadState.status, progress: uploadState.progress, error: uploadState.error }),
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

const { notify } = await import('@/components/ui/notify')

/**
 * jsdom không tải được ảnh thật và `canvas.toBlob` không có sẵn — stub cả hai
 * để luồng crop của ImageCropModal chạy trọn vẹn trong test.
 */
function stubImageAndCanvas() {
  class FakeImage {
    constructor() {
      this.naturalWidth = 1200
      this.naturalHeight = 800
      this.onload = null
      this.onerror = null
    }
    set src(value) {
      this._src = value
      setTimeout(() => this.onload?.(), 0)
    }
    get src() {
      return this._src
    }
    setAttribute() {}
    addEventListener(type, handler) {
      if (type === 'load') setTimeout(() => handler(), 0)
      if (type === 'error') setTimeout(() => handler(new Event('error')), 0)
    }
  }
  vi.stubGlobal('Image', FakeImage)
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-preview')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: () => {},
    drawImage: () => {},
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (cb) {
    cb(new Blob(['cropped'], { type: 'image/jpeg' }))
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  upload.mockImplementation(async (file) => ({
    publicId: file.name,
    url: `https://example.org/${file.name}`,
  }))
  uploadState.status = 'idle'
  uploadState.progress = 0
  uploadState.error = null
})

afterEach(() => {
  cleanup()
  // Radix Dialog khoá scroll + chặn pointer-events trên body; cần gỡ lại
  // để test sau không bị chặn tương tác.
  document.body.style.pointerEvents = ''
  document.body.removeAttribute('data-scroll-locked')
  document.body.style.overflow = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  uploadState.status = 'idle'
  uploadState.progress = 0
  uploadState.error = null
})

describe('FileUpload batch attachments', () => {
  it('retains every file in a multi-file upload and reports busy state', async () => {
    const onChange = vi.fn()
    const onBusy = vi.fn()
    const { container } = render(<FileUpload onChange={onChange} onBusy={onBusy} />)
    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [new File(['a'], 'guide.docx'), new File(['b'], 'slides.pptx')] } })
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ name: 'guide.docx' }), expect.objectContaining({ name: 'slides.pptx' })])))
    expect(onBusy).toHaveBeenCalledWith(true)
    expect(onBusy).toHaveBeenLastCalledWith(false)
  })
})

describe('FileUpload — báo lỗi qua notify', () => {
  it('báo lỗi 1 lần khi file vượt quá dung lượng cho phép', () => {
    const { container } = render(<FileUpload maxSizeMb={1} />)
    const tooBig = new File(['x'], 'nho.txt')
    Object.defineProperty(tooBig, 'size', { value: 2 * 1024 * 1024 })

    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [tooBig] } })

    expect(notify.error).toHaveBeenCalledTimes(1)
    expect(notify.error).toHaveBeenCalledWith(expect.stringContaining('vượt quá 1MB'))
  })

  it('không render banner lỗi tự dựng nữa', () => {
    const { container } = render(<FileUpload maxSizeMb={1} />)
    const tooBig = new File(['x'], 'nho.txt')
    Object.defineProperty(tooBig, 'size', { value: 2 * 1024 * 1024 })

    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [tooBig] } })

    expect(container.querySelector('.text-red-700')).toBeNull()
  })

  it('báo lỗi 1 lần khi upload thất bại', async () => {
    upload.mockRejectedValueOnce(new Error('Mạng bị ngắt'))
    const { container } = render(<FileUpload />)

    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [new File(['a'], 'guide.docx')] },
    })

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error).toHaveBeenCalledWith('Mạng bị ngắt')
  })

  it('không báo lỗi trùng lặp khi hook upload báo lỗi và component cũng bắt lỗi', async () => {
    upload.mockRejectedValueOnce(new Error('Mạng bị ngắt'))
    uploadState.status = 'error'
    uploadState.error = new Error('Mạng bị ngắt')

    const { container } = render(<FileUpload />)

    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [new File(['a'], 'guide.docx')] },
    })

    await waitFor(() => expect(notify.error).toHaveBeenCalled())
    expect(notify.error).toHaveBeenCalledTimes(1)
  })

  it('báo lỗi 1 lần khi ảnh đã cắt không upload được', async () => {
    stubImageAndCanvas()
    upload.mockRejectedValueOnce(new Error('Upload ảnh thất bại'))
    const { container } = render(<FileUpload kind="image" cropAspect={3 / 2} />)

    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [new File(['a'], 'cover.jpg', { type: 'image/jpeg' })] },
    })

    // Modal crop mở ra; chọn vùng cắt rồi bấm xác nhận để kích hoạt luồng upload.
    await screen.findByTestId('crop-complete')
    fireEvent.click(screen.getByTestId('crop-complete'))
    fireEvent.click(screen.getByRole('button', { name: /Cắt & sử dụng/ }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error).toHaveBeenCalledWith('Upload ảnh thất bại')
  })

  it('không báo lỗi khi upload thành công', async () => {
    function Host() {
      const [items, setItems] = useState([])
      return <FileUpload value={items} onChange={setItems} />
    }
    const { container } = render(<Host />)

    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [new File(['a'], 'guide.docx')] },
    })

    await waitFor(() => expect(container.querySelector('li')).toBeInTheDocument())
    expect(notify.error).not.toHaveBeenCalled()
    expect(notify.success).not.toHaveBeenCalled()
  })
})
