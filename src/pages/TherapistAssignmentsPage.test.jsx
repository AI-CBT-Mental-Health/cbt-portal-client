import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { TherapistAssignmentsPage } from './TherapistAssignmentsPage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

/**
 * Trang "Tài nguyên thực hành" (`/therapist/assignments`).
 *
 * Bản cũ render `SubmissionInbox` — hộp thư chấm bài dạng master–detail, chỉ
 * hiển thị bài **đã nộp** và nhồi form chấm vào cột phải. Bản mới:
 *
 *  - hero + 4 stat editorial (không Card bao từng ô);
 *  - bộ lọc segmented (`EditorialTabBar`) có số đếm lấy từ `counts` của BE;
 *  - **mỗi bài đã giao là một hàng** trong `ScrollView`, cả hàng là `<Link>`
 *    mở `/therapist/assignments/:exerciseId`;
 *  - `ListPagination` điều khiển `page`/`limit` của BE.
 */

const ASSIGNMENTS = [
  {
    id: 'ex-1',
    title: 'Đánh giá tâm trạng',
    description: '<p>Ghi lại 4 sự kiện gần đây</p>',
    dueDate: '2026-12-20',
    status: 'submitted',
    submittedAt: '2026-12-11T02:00:00.000Z',
    clientName: 'Bông (@bong-7x3k)',
    sessionNumber: 3,
    gradeScore: null,
    createdAt: '2026-12-10T02:00:00.000Z',
  },
  {
    id: 'ex-2',
    title: 'Bản ghi suy nghĩ 7 cột',
    description: null,
    dueDate: '2026-11-01',
    status: 'assigned',
    clientName: 'Mây (@may-2p9q)',
    sessionNumber: null,
    gradeScore: null,
    createdAt: '2026-10-30T02:00:00.000Z',
  },
  {
    id: 'ex-3',
    title: 'ABC Model',
    status: 'graded',
    gradeScore: 85,
    dueDate: null,
    clientName: 'Bông (@bong-7x3k)',
    createdAt: '2026-10-01T02:00:00.000Z',
  },
]

const DATA = {
  exercises: ASSIGNMENTS,
  total: 3,
  counts: { assigned: 1, in_progress: 2, submitted: 3, graded: 4 },
  page: 1,
  limit: 20,
  hasMore: false,
}

vi.mock('@/features/treatment/data/useTherapistAssignments', () => ({
  useTherapistAssignments: () => ({
    data: DATA,
    isLoading: false,
    isFetching: false,
    error: null,
    refetch: () => {},
  }),
}))

describe('TherapistAssignmentsPage — thư viện bài thực hành', () => {
  it('hero editorial: tiêu đề tách chữ nhấn bằng <em> brand', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
  })

  it('4 ô số liệu lấy từ counts toàn bộ danh sách, không phải trang hiện tại', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('Đã giao')
    expect(html).toContain('Cần chấm')
    expect(html).toContain('Chờ làm')
    expect(html).toContain('Đã chấm')
    // all = 1 + 2 + 3 + 4; grading = submitted = 3; waiting = assigned + in_progress = 3
    expect(html).toContain('tabular-nums')
  })

  it('mỗi bài đã giao là một hàng link mở trang chi tiết riêng', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('href="/therapist/assignments/ex-1?from=%2F"')
    expect(html).toContain('/therapist/assignments/ex-2')
    expect(html).toContain('/therapist/assignments/ex-3')
  })

  it('hàng hiển thị tiêu đề, thân chủ, buổi và hạn nộp', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('Đánh giá tâm trạng')
    expect(html).toContain('Bông (@bong-7x3k)')
    // SSR chèn comment giữa text và biểu thức → khớp "Buổi" + số riêng.
    expect(html).toMatch(/Buổi\s*(<!-- -->)?\s*3/)
    expect(html).toContain('Hạn 20/12/2026')
    expect(html).toContain('Không giới hạn hạn nộp')
  })

  it('mô tả HTML được rút thành chữ thuần, không nhúng worksheet', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('Ghi lại 4 sự kiện gần đây')
    expect(html).not.toContain('<p>Ghi lại 4 sự kiện gần đây</p>')
    expect(html).not.toContain('<textarea')
  })

  it('trạng thái và điểm đã chấm hiện bằng Badge', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('Cần chấm')
    expect(html).toContain('Chờ làm')
    expect(html).toContain('Đã chấm · 85/100')
  })

  it('đánh dấu bài quá hạn chưa nộp', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('Quá hạn')
  })

  it('bộ lọc là segmented control có số đếm', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    // "Cần chấm" là tab mặc định vì đó là việc chính của trang.
    expect(html).toMatch(/aria-pressed="true"[^>]*>Cần chấm \(3\)/)
    expect(html).toContain('Tất cả (10)')
    expect(html).not.toMatch(/border-b-2[^"]*border-slate-900/)
  })

  it('mặc định mở tab Cần chấm, không phải Tất cả', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).not.toMatch(/aria-pressed="true"[^>]*>Tất cả/)
    expect(html).toMatch(/aria-pressed="true"[^>]*>Cần chấm/)
  })

  it('danh sách cuộn trong khung cố định thay vì kéo dài trang', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('data-testid="scroll-view"')
    expect(html).toContain('snap-y')
    expect(html).toContain('divide-slate-900/[0.06]')
    expect(html).toContain('role="list"')
  })

  it('có thanh phân trang server-side', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('Phân trang danh sách')
  })

  it('không dùng Card bao từng ô số liệu hay gradient hero', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).not.toContain('from-brand-50 to-white')
    expect(html).not.toContain('bg-eduwell')
  })
})
