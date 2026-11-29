import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LessonWorksheet } from './LessonWorksheet'

const request = vi.hoisted(() => vi.fn())
vi.mock('@/core/http/httpClient', () => ({ apiFetch: request }))
vi.mock('./SubmissionFiles', () => ({
  SubmissionFiles: ({ files, onChange, readOnly }) => (
    <div>
      {files.map((file) => (
        <span key={file.id}>{file.name}</span>
      ))}
      {!readOnly && (
        <button onClick={() => onChange([{ id: 'file-1', name: 'Bài làm.docx' }])}>
          Chọn tệp kiểm thử
        </button>
      )}
    </div>
  ),
}))
vi.mock('./SubmissionHistory', () => ({ SubmissionHistory: () => <p>Lịch sử bài nộp</p> }))

function open(exercise) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LessonWorksheet exercise={{ id: 'e1', title: 'Nhật ký', ...exercise }} />
    </QueryClientProvider>,
  )
}

describe('LessonWorksheet file submissions', () => {
  beforeEach(() => {
    request.mockReset()
    request.mockResolvedValue({ versions: [], files: [] })
  })

  it('prevents submitting before a file has been uploaded', async () => {
    open({ status: 'assigned' })
    await screen.findByRole('button', { name: 'Chọn tệp kiểm thử' })
    expect(screen.getByRole('button', { name: 'Nộp bài tập' })).toBeDisabled()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('submits only the uploaded attachment identifiers', async () => {
    open({ status: 'assigned' })
    fireEvent.click(screen.getByRole('button', { name: 'Chọn tệp kiểm thử' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Nộp bài tập' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Nộp bài tập' }))
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith('/exercises/e1/work', {
        method: 'POST',
        body: { attachments: [{ id: 'file-1' }] },
      }),
    )
    expect(await screen.findByText(/Đã nộp bài/)).toBeInTheDocument()
  })

  it('shows submitted files and history without an upload control', async () => {
    request.mockResolvedValue({
      versions: [{ answer: { attachments: [{ id: 'file-1' }] } }],
      files: [{ id: 'file-1', name: 'Bài làm.docx' }],
    })
    open({ status: 'submitted' })
    expect(await screen.findByText('Bài làm.docx')).toBeInTheDocument()
    expect(screen.getByText('Lịch sử bài nộp')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Chọn tệp kiểm thử' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Nộp bài tập' })).toBeNull()
  })
})
