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

const SNAPSHOT = {
  handoutId: 'thought-record-7col',
  title: 'Thought Record 7-cột',
  category: 'cognitive',
  duration: '20-30 phút',
  source: 'Provider Guide p.145, 147',
  description: null,
  catalogVersion: 1,
  fields: [
    { id: 'situation', label: '(1) Tình huống', type: 'textarea', required: true },
    { id: 'automaticThought', label: '(2) Suy nghĩ tự động', type: 'textarea', required: true },
    {
      id: 'rateMoodNow',
      label: '(7) Đánh giá lại tâm trạng (0-100)',
      type: 'number',
      min: 0,
      max: 100,
      required: true,
    },
  ],
}

function open(exercise) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LessonWorksheet exercise={{ id: 'e1', title: 'Thought Record', ...exercise }} />
    </QueryClientProvider>,
  )
}

describe('LessonWorksheet structured worksheet', () => {
  beforeEach(() => {
    request.mockReset()
    request.mockResolvedValue({
      versions: [],
      files: [],
      assignment: { status: 'assigned', answer: null, worksheetSnapshot: SNAPSHOT },
    })
  })

  it('renders the worksheet fields from the assignment snapshot', async () => {
    open({ status: 'assigned' })
    expect(await screen.findByRole('textbox', { name: /\(1\) Tình huống/ })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /\(2\) Suy nghĩ tự động/ })).toBeInTheDocument()
    expect(
      screen.getByRole('spinbutton', { name: /\(7\) Đánh giá lại tâm trạng/ }),
    ).toBeInTheDocument()
  })

  it('marks required fields so the client knows what must be filled', async () => {
    open({ status: 'assigned' })
    expect(await screen.findByRole('textbox', { name: /\(1\) Tình huống/ })).toBeRequired()
    expect(screen.getAllByText('*').length).toBeGreaterThan(0)
  })

  it('shows the textbook source of the worksheet without the printed page numbers', async () => {
    open({ status: 'assigned' })
    // Nguồn vẫn hiển thị để truy xuất giáo trình, nhưng số trang in đã bị gỡ.
    expect(await screen.findByText(/Provider Guide/)).toBeInTheDocument()
    expect(screen.queryByText(/p\.145/)).toBeNull()
  })

  it('blocks submission while a required field is still empty', async () => {
    open({ status: 'assigned' })
    await screen.findByRole('textbox', { name: /\(1\) Tình huống/ })
    expect(screen.getByRole('button', { name: 'Nộp bài tập' })).toBeDisabled()
  })

  it('submits the worksheet rows without requiring any file', async () => {
    open({ status: 'assigned' })
    await screen.findByRole('textbox', { name: /\(1\) Tình huống/ })
    fireEvent.change(screen.getByRole('textbox', { name: /\(1\) Tình huống/ }), {
      target: { value: 'Họp trễ 15 phút' },
    })
    fireEvent.change(screen.getByRole('textbox', { name: /\(2\) Suy nghĩ tự động/ }), {
      target: { value: 'Mọi người chắc nghĩ tôi vô trách nhiệm' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: /\(7\) Đánh giá lại tâm trạng/ }), {
      target: { value: '30' },
    })
    await waitFor(() => expect(screen.getByRole('button', { name: 'Nộp bài tập' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Nộp bài tập' }))

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith('/exercises/e1/work', {
        method: 'POST',
        body: {
          worksheetRows: [
            { fieldId: 'situation', value: 'Họp trễ 15 phút' },
            { fieldId: 'automaticThought', value: 'Mọi người chắc nghĩ tôi vô trách nhiệm' },
            { fieldId: 'rateMoodNow', value: '30' },
          ],
        },
      }),
    )
    expect(await screen.findByText(/Đã nộp bài/)).toBeInTheDocument()
  })

  it('keeps the file upload path available for assignments without a worksheet snapshot', async () => {
    request.mockResolvedValue({ versions: [], files: [] })
    open({ status: 'assigned' })
    await screen.findByRole('button', { name: 'Chọn tệp kiểm thử' })
    expect(screen.queryByRole('textbox', { name: /\(1\) Tình huống/ })).toBeNull()
  })

  it('shows the saved worksheet answers after submission', async () => {
    request.mockResolvedValue({
      versions: [
        {
          answer: {
            worksheetRows: [
              { fieldId: 'situation', value: 'Họp trễ 15 phút' },
              { fieldId: 'automaticThought', value: 'Tôi vô trách nhiệm' },
              { fieldId: 'rateMoodNow', value: '30' },
            ],
          },
        },
      ],
      files: [],
      assignment: { status: 'submitted', answer: null, worksheetSnapshot: SNAPSHOT },
    })
    open({ status: 'submitted' })
    expect(await screen.findByText('Họp trễ 15 phút')).toBeInTheDocument()
    expect(screen.getByText('Tôi vô trách nhiệm')).toBeInTheDocument()
  })
})
