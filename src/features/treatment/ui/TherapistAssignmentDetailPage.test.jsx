import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { TherapistAssignmentDetailPage } from './TherapistAssignmentDetailPage'

/**
 * Trang chấm/xem chi tiết một bài thực hành — `/therapist/assignments/:exerciseId`.
 *
 * Trang danh sách chỉ liệt kê; mọi việc chấm (chọn lần nộp, điểm theo tiêu chí,
 * nhận xét, công bố) phải nằm ở trang riêng này để có đủ bề ngang cho bảng
 * worksheet và khung xem tệp.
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

vi.mock('@/features/curricula/ui/AssignmentMaterials', () => ({
  AssignmentMaterials: ({ materials }) => (
    <p>Tài liệu: {materials.map((item) => item.name).join(', ')}</p>
  ),
}))

vi.mock('./VersionedSubmissionReview', () => ({
  VersionedSubmissionReview: ({ exerciseId, legacy }) => (
    <div>
      <p>Khu chấm bài {exerciseId}</p>
      {legacy}
    </div>
  ),
}))

const ASSIGNMENT = {
  id: 'ex-1',
  title: 'Bản ghi suy nghĩ 7 cột',
  description: '<p>Điền mỗi ngày một lần</p>',
  dueDate: '2026-12-20',
  status: 'submitted',
  allowLateSubmission: true,
  materials: [{ name: 'Hướng dẫn.pdf', url: 'https://example.org/a.pdf' }],
  createdAt: '2026-12-10T02:00:00.000Z',
  updatedAt: '2026-12-10T02:00:00.000Z',
  submittedAt: '2026-12-11T02:00:00.000Z',
  clientId: 'client-1',
  clientName: 'Bông (@bong-7x3k)',
  courseId: 'course-1',
  sessionNumber: 3,
  gradeScore: null,
  gradeFeedback: null,
  worksheetSnapshot: null,
}

function workResponse(overrides = {}) {
  return {
    assignment: { ...ASSIGNMENT, ...(overrides.assignment ?? {}) },
    rubric: overrides.rubric ?? [],
    files: [],
    versions: overrides.versions ?? [
      { id: 'v1', version: 1, submittedAt: '2026-12-11T02:00:00.000Z', answer: {}, review: null },
    ],
  }
}

function renderPage(response = workResponse(), search = '') {
  request.mockImplementation((url) => {
    if (String(url).endsWith('/work')) {
      return response instanceof Error ? Promise.reject(response) : Promise.resolve(response)
    }
    return Promise.resolve({ exercises: [], total: 0, counts: {} })
  })
  return render(
    <MemoryRouter initialEntries={[`/therapist/assignments/ex-1${search}`]}>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <Routes>
          <Route path="/therapist/assignments/:exerciseId" element={<TherapistAssignmentDetailPage />} />
          <Route path="/therapist/assignments" element={<p>Danh sách bài thực hành</p>} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('TherapistAssignmentDetailPage', () => {
  beforeEach(() => {
    request.mockReset()
  })

  it('hiển thị đề bài, thân chủ, buổi và hạn nộp từ /work', async () => {
    renderPage()
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'Bản ghi suy nghĩ 7 cột',
    )
    expect(screen.getByText('Bông (@bong-7x3k)')).toBeInTheDocument()
    expect(screen.getByText(/Buổi 3/)).toBeInTheDocument()
    expect(screen.getByText(/Hạn nộp 20\/12\/2026/)).toBeInTheDocument()
    expect(screen.getByText('Điền mỗi ngày một lần')).toBeInTheDocument()
  })

  it('nhúng khu chấm bài theo phiên bản cho đúng bài tập', async () => {
    renderPage()
    expect(await screen.findByText('Khu chấm bài ex-1')).toBeInTheDocument()
  })

  it('hiện trạng thái và lần nộp mới nhất', async () => {
    renderPage()
    expect(await screen.findByText('Cần chấm')).toBeInTheDocument()
    expect(screen.getByText(/Nộp lần 1/)).toBeInTheDocument()
  })

  it('hiện tài liệu đính kèm của đề bài', async () => {
    renderPage()
    expect(await screen.findByText('Tài liệu: Hướng dẫn.pdf')).toBeInTheDocument()
  })

  it('dựng link sửa đề bài từ courseId + sessionNumber của bài', async () => {
    renderPage()
    const link = await screen.findByRole('link', { name: /Sửa đề bài/ })
    expect(link).toHaveAttribute(
      'href',
      '/therapist/clients/client-1/courses/course-1/assignments/ex-1/edit?sessionNumber=3',
    )
  })

  it('quay lại đúng vị trí danh sách đã gắn vào link', async () => {
    renderPage(workResponse(), '?from=%2Ftherapist%2Fassignments%3Fpage%3D2')
    const back = await screen.findByRole('link', { name: /Danh sách bài thực hành/ })
    expect(back).toHaveAttribute('href', '/therapist/assignments?page=2')
  })

  it('bỏ qua `from` không phải đường dẫn nội bộ (chống open redirect)', async () => {
    renderPage(workResponse(), '?from=https%3A%2F%2Fevil.example')
    const back = await screen.findByRole('link', { name: /Danh sách bài thực hành/ })
    expect(back).toHaveAttribute('href', '/therapist/assignments')
  })

  it('hiện thông báo khi không tải được bài', async () => {
    renderPage(new Error('Không có quyền'))
    expect(await screen.findByText('Không có quyền')).toBeInTheDocument()
  })
})
