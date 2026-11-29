import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PrivateFileViewer, SubmissionFiles } from './SubmissionFiles'

const http = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn() }))
vi.mock('@/core/http/httpClient', () => ({ httpClient: http }))
vi.mock('./MaterialViewer', () => ({ MaterialViewer: ({ material }) => <p>{material.name}</p> }))

beforeEach(() => vi.clearAllMocks())

describe('private submission files', () => {
  it('keeps submission blocked after an upload fails until the failed file is removed', async () => {
    http.post.mockRejectedValue(new Error('Upload failed'))
    const busy = vi.fn()
    render(<SubmissionFiles exerciseId="e1" files={[]} onChange={vi.fn()} onBusy={busy} />)
    fireEvent.change(screen.getByLabelText('Tải tệp bài làm'), {
      target: { files: [new File(['notes'], 'notes.txt', { type: 'text/plain' })] },
    })
    await screen.findByText(/Upload failed/)
    await waitFor(() => expect(busy).toHaveBeenLastCalledWith(true))
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ tệp lỗi' }))
    await waitFor(() => expect(busy).toHaveBeenLastCalledWith(false))
  })

  it('retries a failed file and returns its authorized metadata', async () => {
    http.post
      .mockRejectedValueOnce(new Error('Upload failed'))
      .mockResolvedValueOnce({ id: 'f1', name: 'notes.txt' })
    const change = vi.fn()
    render(<SubmissionFiles exerciseId="e1" files={[]} onChange={change} />)
    fireEvent.change(screen.getByLabelText('Tải tệp bài làm'), {
      target: { files: [new File(['notes'], 'notes.txt')] },
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }))
    await waitFor(() => expect(change).toHaveBeenCalled())
    expect(change.mock.calls[0][0]([])).toEqual([{ id: 'f1', name: 'notes.txt' }])
  })

  it('rejects oversized files before sending bytes', async () => {
    const file = new File(['notes'], 'large.txt')
    Object.defineProperty(file, 'size', { value: 51 * 1024 * 1024 })
    render(<SubmissionFiles exerciseId="e1" files={[]} onChange={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Tải tệp bài làm'), { target: { files: [file] } })
    await screen.findByText(/Tệp vượt quá 50MB/)
    expect(http.post).not.toHaveBeenCalled()
  })

  it('shows an explicit error when private access fails', async () => {
    http.get.mockRejectedValue(new Error('Forbidden'))
    render(<PrivateFileViewer exerciseId="e1" file={{ id: 'f1' }} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('không có quyền xem')
  })
})
