import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { UploadList } from './upload-list'

const downloadUpload = vi.hoisted(() => vi.fn(async () => true))
const listUploads = vi.hoisted(() => vi.fn(() => []))

vi.mock('@/core/storage/downloadUpload', () => ({ downloadUpload }))
vi.mock('@/core/storage/uploadMeta', () => ({
  listUploads: (...args) => listUploads(...args),
  formatFileSize: (bytes) => `${bytes} B`,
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

beforeEach(() => {
  vi.clearAllMocks()
  downloadUpload.mockResolvedValue(true)
  listUploads.mockReturnValue([])
})

afterEach(() => {
  cleanup()
})

describe('UploadList — báo lỗi qua notify', () => {
  it('báo lỗi qua notify.error khi không tải được tệp', async () => {
    listUploads.mockReturnValue([
      { id: 'u1', name: 'handout.pdf', mime: 'application/pdf', size: 1024 },
    ])
    downloadUpload.mockResolvedValue(false)

    render(<UploadList scope="handouts" scopeId="c1" />)

    fireEvent.click(screen.getByRole('button', { name: 'Tải xuống handout.pdf' }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error).toHaveBeenCalledWith(
      expect.stringContaining('Không tìm thấy nội dung tệp'),
    )
  })

  it('không render dòng lỗi tự dựng nữa', async () => {
    listUploads.mockReturnValue([
      { id: 'u1', name: 'handout.pdf', mime: 'application/pdf', size: 1024 },
    ])
    downloadUpload.mockResolvedValue(false)

    const { container } = render(<UploadList scope="handouts" scopeId="c1" />)

    fireEvent.click(screen.getByRole('button', { name: 'Tải xuống handout.pdf' }))

    await waitFor(() => expect(notify.error).toHaveBeenCalled())
    expect(container.querySelector('.text-red-600')).toBeNull()
  })

  it('không báo lỗi khi tải được tệp', async () => {
    listUploads.mockReturnValue([
      { id: 'u1', name: 'handout.pdf', mime: 'application/pdf', size: 1024 },
    ])

    render(<UploadList scope="handouts" scopeId="c1" />)

    fireEvent.click(screen.getByRole('button', { name: 'Tải xuống handout.pdf' }))

    await waitFor(() => expect(downloadUpload).toHaveBeenCalled())
    expect(notify.error).not.toHaveBeenCalled()
  })
})
