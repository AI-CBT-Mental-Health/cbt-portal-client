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

describe('LessonWorksheet khi tham vấn viên yêu cầu nộp lại', () => {
  const rows = {
    worksheetRows: [
      { fieldId: 'situation', value: 'Họp trễ 15 phút' },
      { fieldId: 'automaticThought', value: 'Tôi vô trách nhiệm' },
      { fieldId: 'rateMoodNow', value: '30' },
    ],
  }

  beforeEach(() => {
    request.mockReset()
  })

  it('hiện lý do nộp lại lấy từ review của phiên bản bị trả', async () => {
    request.mockResolvedValue({
      versions: [
        {
          version: 1,
          answer: rows,
          review: { action: 'revision', score: 0, feedback: 'Bài lạc đề, cần làm lại cột (2).' },
        },
      ],
      files: [],
      assignment: { status: 'revision_requested', answer: null, worksheetSnapshot: SNAPSHOT },
    })
    open({ status: 'revision_requested' })
    expect(
      await screen.findByText('Tham vấn viên yêu cầu bạn nộp lại bài'),
    ).toBeInTheDocument()
    expect(await screen.findByText('Bài lạc đề, cần làm lại cột (2).')).toBeInTheDocument()
    expect(screen.queryByText(/Đã nộp bài/)).toBeNull()
  })

  it('cho nộp lại dù hạn cũ đã qua, không báo hết hạn', async () => {
    request.mockResolvedValue({
      versions: [{ version: 1, answer: rows, review: { action: 'revision', feedback: 'Làm lại.' } }],
      files: [],
      assignment: { status: 'revision_requested', answer: null, worksheetSnapshot: SNAPSHOT },
    })
    open({ status: 'revision_requested', dueDate: '2020-01-01' })
    const button = await screen.findByRole('button', { name: 'Nộp lại bài đã sửa' })
    await waitFor(() => expect(button).toBeEnabled())
    expect(screen.queryByText(/Đã hết hạn nộp/)).toBeNull()
    fireEvent.click(button)
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith('/exercises/e1/work', {
        method: 'POST',
        body: expect.objectContaining({ worksheetRows: rows.worksheetRows }),
      }),
    )
  })

  it('nhận diện yêu cầu nộp lại của bài nộp một lượt qua gradeFeedback', async () => {
    request.mockResolvedValue({
      versions: [],
      files: [],
      assignment: {
        status: 'revision_requested',
        answer: { attachments: [] },
        gradeFeedback: 'Thiếu phần đánh giá lại cảm xúc.',
        worksheetSnapshot: SNAPSHOT,
      },
    })
    open({ status: 'revision_requested', gradeFeedback: 'Thiếu phần đánh giá lại cảm xúc.' })
    expect(
      await screen.findByText('Tham vấn viên yêu cầu bạn nộp lại bài'),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('Thiếu phần đánh giá lại cảm xúc.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nộp lại bài đã sửa' })).toBeInTheDocument()
  })

  it('không hiện băng yêu cầu nộp lại với bài đã công bố kết quả', async () => {
    request.mockResolvedValue({
      versions: [
        { version: 1, answer: rows, review: { action: 'publish', score: 80, feedback: 'Tốt.' } },
      ],
      files: [],
      assignment: { status: 'graded', answer: null, worksheetSnapshot: SNAPSHOT },
    })
    open({ status: 'graded' })
    expect(await screen.findByText(/Đã nộp bài/)).toBeInTheDocument()
    expect(screen.queryByText('Tham vấn viên yêu cầu bạn nộp lại bài')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Nộp lại bài đã sửa' })).toBeNull()
  })
})
