import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AssignmentEditorPage } from './AssignmentEditorPage'

/**
 * Trang **sửa chi tiết** bài tập đã giao.
 *
 *   /therapist/clients/:clientId/courses/:courseId/assignments/:exerciseId/edit
 *
 * Trang gọi `GET /exercises/:id/work` để lấy đề bài đầy đủ (mô tả, tài liệu,
 * chính sách nộp trễ, rubric, snapshot worksheet) rồi `PATCH /exercises/:id`
 * khi lưu. Hành vi quan trọng:
 *
 *  - sửa được **bảng worksheet** chứ không chỉ tiêu đề;
 *  - bài **đã có bài nộp** thì khoá bảng + tiêu chí (BE trả 409 nếu đổi);
 *  - không gửi rubric/worksheetSnapshot khi chúng bị khoá.
 */

const request = vi.hoisted(() => vi.fn())
vi.mock('@/core/http/httpClient', () => ({ apiFetch: request }))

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

const SNAPSHOT = {
  handoutId: 'thought-record-7col',
  title: 'Bản ghi suy nghĩ 7 cột',
  fields: [
    { id: 'situation', label: 'Tình huống', type: 'textarea' },
    { id: 'thoughts', label: 'Suy nghĩ', type: 'textarea' },
  ],
  layout: {
    type: 'table',
    tables: [
      {
        id: 'table-1',
        title: 'Bản ghi nhận suy nghĩ (Thought Record) — 7 cột',
        columns: [
          { id: 'situation', label: 'Tình huống' },
          { id: 'thoughts', label: 'Suy nghĩ' },
        ],
        rows: [{ id: 'row-1', label: '', cells: ['situation', 'thoughts'] }],
      },
    ],
  },
}

const ASSIGNMENT = {
  id: 'ex-1',
  title: 'Bản ghi suy nghĩ 7 cột',
  description: 'Điền hằng ngày',
  dueDate: '2026-12-20',
  status: 'assigned',
  allowLateSubmission: false,
  materials: [],
  createdAt: '2026-12-10T02:00:00.000Z',
  updatedAt: '2026-12-10T02:00:00.000Z',
  submittedAt: null,
  worksheetSnapshot: SNAPSHOT,
}

function workResponse(overrides = {}) {
  return {
    assignment: { ...ASSIGNMENT, ...(overrides.assignment ?? {}) },
    rubric: overrides.rubric ?? [{ id: 'r1', label: 'Đúng cấu trúc', maxScore: 10 }],
    files: [],
    versions: overrides.versions ?? [],
  }
}

function renderPage(response = workResponse()) {
  request.mockImplementation((url) => {
    if (url.endsWith('/work')) return Promise.resolve(response)
    return Promise.resolve({})
  })
  return render(
    <MemoryRouter
      initialEntries={[
        '/therapist/clients/client/courses/c1/assignments/ex-1/edit?sessionNumber=1',
      ]}
    >
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
          })
        }
      >
        <Routes>
          <Route
            path="/therapist/clients/:clientId/courses/:courseId/assignments/:exerciseId/edit"
            element={<AssignmentEditorPage />}
          />
          <Route
            path="/therapist/clients/:clientId/courses/:courseId/workspace"
            element={<p>Trở lại buổi trị liệu</p>}
          />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('AssignmentEditorPage — bài chưa nộp', () => {
  beforeEach(() => {
    request.mockReset()
  })

  it('nạp đề bài hiện tại vào form, kể cả tài liệu và chính sách nộp trễ', async () => {
    renderPage()
    expect(await screen.findByLabelText('Tên bài tập')).toHaveValue('Bản ghi suy nghĩ 7 cột')
    expect(screen.getByLabelText('Hướng dẫn làm bài')).toHaveValue('Điền hằng ngày')
    expect(screen.getByRole('button', { name: 'Chọn hạn nộp' })).toHaveTextContent('20/12/2026')
  })

  it('hiện bảng worksheet để sửa chi tiết đề bài', async () => {
    renderPage()
    const region = await screen.findByRole('region', { name: 'Bảng bài tập' })
    expect(within(region).getAllByRole('table').length).toBeGreaterThan(0)
    expect(within(region).getByDisplayValue('Tình huống')).toBeInTheDocument()
    expect(within(region).getAllByRole('button', { name: /Thêm dòng vào/ }).length).toBeGreaterThan(
      0,
    )
  })

  it('hiện tiêu chí chấm hiện có và cho thêm tiêu chí', async () => {
    renderPage()
    expect(await screen.findByDisplayValue('Đúng cấu trúc')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thêm tiêu chí' })).toBeInTheDocument()
  })

  it('gửi PATCH kèm worksheet và tiêu chí đã sửa', async () => {
    const view = renderPage()
    await screen.findByLabelText('Tên bài tập')
    fireEvent.change(screen.getByLabelText('Tên bài tập'), { target: { value: 'Tên mới' } })
    // Sửa một ô trong bảng → snapshot phải được gửi kèm.
    fireEvent.change(screen.getByLabelText(/Nội dung ô .*Tình huống/), {
      target: { value: 'Sáng nay' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/ }))

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/exercises/ex-1',
        expect.objectContaining({ method: 'PATCH' }),
      ),
    )
    const [, options] = request.mock.calls.find(([url]) => url === '/exercises/ex-1')
    expect(options.body).toMatchObject({
      title: 'Tên mới',
      allowLateSubmission: false,
      materials: [],
      rubric: [{ id: 'r1', label: 'Đúng cấu trúc', maxScore: 10 }],
    })
    expect(options.body.worksheetSnapshot).toMatchObject({ handoutId: SNAPSHOT.handoutId })
    expect(await view.findByText('Trở lại buổi trị liệu')).toBeInTheDocument()
  })

  it('không gửi worksheetSnapshot khi bảng không bị sửa', async () => {
    renderPage()
    await screen.findByLabelText('Tên bài tập')
    fireEvent.change(screen.getByLabelText('Tên bài tập'), { target: { value: 'Chỉ đổi tên' } })
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/ }))

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/exercises/ex-1',
        expect.objectContaining({ method: 'PATCH' }),
      ),
    )
    const [, options] = request.mock.calls.find(([url]) => url === '/exercises/ex-1')
    expect(options.body).not.toHaveProperty('worksheetSnapshot')
  })

  it('không cho lưu khi tiêu đề trống', async () => {
    renderPage()
    await screen.findByLabelText('Tên bài tập')
    fireEvent.change(screen.getByLabelText('Tên bài tập'), { target: { value: '   ' } })
    expect(screen.getByRole('button', { name: /Lưu thay đổi/ })).toBeDisabled()
  })

  it('hiện lỗi và ở lại trang khi PATCH thất bại', async () => {
    renderPage()
    await screen.findByLabelText('Tên bài tập')
    request.mockImplementation((url) => {
      if (url.endsWith('/work')) return Promise.resolve(workResponse())
      return Promise.reject(new Error('Không có quyền sửa bài tập này'))
    })
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Không có quyền sửa bài tập này')
  })
})

describe('AssignmentEditorPage — bài đã có bài nộp', () => {
  beforeEach(() => {
    request.mockReset()
  })

  it('khoá bảng worksheet và giải thích lý do', async () => {
    renderPage(
      workResponse({
        assignment: { submittedAt: '2026-12-11T02:00:00.000Z', status: 'submitted' },
        versions: [{ id: 'v1', version: 1 }],
      }),
    )
    expect(await screen.findByText(/Bệnh nhân đã nộp bài nên bảng bị khoá/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Thêm dòng vào/ })).toBeNull()
  })

  it('khoá tiêu chí chấm và không gửi rubric khi lưu', async () => {
    renderPage(
      workResponse({
        assignment: { submittedAt: '2026-12-11T02:00:00.000Z', status: 'submitted' },
        versions: [{ id: 'v1', version: 1 }],
      }),
    )
    expect(
      await screen.findByText(/Bài đã có bài nộp nên không đổi được tiêu chí chấm/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Thêm tiêu chí' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/ }))
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/exercises/ex-1',
        expect.objectContaining({ method: 'PATCH' }),
      ),
    )
    const [, options] = request.mock.calls.find(([url]) => url === '/exercises/ex-1')
    expect(options.body).not.toHaveProperty('rubric')
  })
})
