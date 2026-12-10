import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { DashboardShell } from './DashboardShell'

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: { items: [] } }),
  useMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))
vi.mock('@/features/auth/data/useAuth', () => ({
  useLogout: () => ({ mutate: vi.fn() }),
}))

vi.mock('@/features/clinical/data/useClinical', () => ({
  usePhq9History: () => ({ data: { phq9: [] }, isLoading: false }),
}))

vi.mock('@/stores/activeThreadStore', () => ({
  useActiveThreadStore: (selector) => selector({ activeThread: null }),
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector) => selector({ user: { fullName: 'Client Demo', role: 'client' } }),
}))

// `role` ở đây là vai trò người dùng, không phải ARIA role; truyền qua biến
// để rule jsx-a11y/aria-role không nhầm (router.jsx cũng làm vậy).
const CLIENT_ROLE = 'client'
const THERAPIST_ROLE = 'therapist'

function renderClientShell() {
  return render(
    <MemoryRouter initialEntries={['/client/dashboard']}>
      <Routes>
        <Route path="/client/*" element={<DashboardShell role={CLIENT_ROLE} />} />
      </Routes>
    </MemoryRouter>,
  )
}

function openGroup(label) {
  const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' })
  fireEvent.click(within(nav).getByRole('button', { name: new RegExp(label) }))
  return screen.getByRole('menu', { name: label })
}

const GROUPS = {
  'Đánh giá': ['/client/intake', '/client/mood'],
  'Tham vấn viên': [
    '/client/counselors',
    '/client/my-requests',
    '/client/chat',
    '/client/sessions',
  ],
  'Hỗ trợ': ['/client/chat/ai', '/client/crisis-support'],
}

function hrefsOf(menu) {
  return within(menu)
    .getAllByRole('menuitem')
    .map((a) => a.getAttribute('href'))
}

vi.mock('@/features/schedule/data/useAppointmentNotifications', () => ({
  useAppointmentNotifications: vi.fn(),
}))

describe('DashboardShell — staff navigation', () => {
  it('admin exposes every management group in the shared header', () => {
    const staffRole = 'admin'
    render(
      <MemoryRouter initialEntries={['/admin/users']}>
        <Routes>
          <Route path="/admin/*" element={<DashboardShell role={staffRole} />} />
        </Routes>
      </MemoryRouter>,
    )
    const nav = screen.getByRole('navigation', { name: 'Điều hướng quản lý' })
    fireEvent.click(within(nav).getByRole('button', { name: 'Con người' }))
    expect(
      within(screen.getByRole('menu', { name: 'Con người' })).getByRole('menuitem', {
        name: /Người dùng/,
      }),
    ).toHaveAttribute('href', '/admin/users')
    expect(within(nav).getByRole('button', { name: 'Con người' })).toHaveAttribute(
      'data-active',
      'true',
    )
  })
  it('supervisor keeps its workflow links accessible in the shared header', () => {
    const staffRole = 'supervisor'
    render(
      <MemoryRouter initialEntries={['/supervisor/dashboard']}>
        <Routes>
          <Route path="/supervisor/*" element={<DashboardShell role={staffRole} />} />
        </Routes>
      </MemoryRouter>,
    )
    const nav = screen.getByRole('navigation', { name: 'Điều hướng quản lý' })
    expect(within(nav).getAllByRole('link').length).toBeGreaterThan(3)
    expect(within(nav).getByRole('link', { current: 'page' })).toHaveAttribute(
      'href',
      '/supervisor/dashboard',
    )
  })
})

describe('DashboardShell — client top nav', () => {
  it('chia thành 3 nhóm và không hiển thị Bài viết trên header', () => {
    renderClientShell()
    const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' })
    expect(within(nav).getAllByRole('button', { expanded: false })).toHaveLength(3)
    expect(screen.getByRole('link', { name: 'Dành cho bạn' })).toHaveAttribute(
      'href',
      '/client/dashboard',
    )
    expect(screen.getByRole('link', { name: 'Chương trình của tôi' })).toHaveAttribute(
      'href',
      '/client/sessions',
    )
    expect(within(nav).queryByRole('link', { name: 'Bài viết' })).toBeNull()
    expect(within(nav).queryByRole('link', { name: 'Bài tập & ôn tập' })).toBeNull()
    expect(within(nav).queryByRole('button', { name: 'Thực hành CBT' })).toBeNull()
  })

  it('tìm chương trình từ header và chuyển đến danh sách đã lọc', () => {
    render(
      <MemoryRouter initialEntries={['/client/dashboard']}>
        <Routes>
          <Route path="/client/*" element={<DashboardShell role={CLIENT_ROLE} />}>
            <Route path="sessions" element={<p>Danh sách đã tìm</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByRole('searchbox', { name: 'Tìm chương trình điều trị' }), {
      target: { value: 'lo âu' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Tìm chương trình', exact: true }))
    expect(screen.getByText('Danh sách đã tìm')).toBeInTheDocument()
  })

  it('mở menu di động và điều hướng đến đánh giá ban đầu', () => {
    renderClientShell()
    fireEvent.click(screen.getByRole('button', { name: 'Mở menu', exact: true }))
    const mobile = screen.getByRole('navigation', { name: 'Điều hướng di động' })
    expect(within(mobile).getByRole('link', { name: 'Đánh giá ban đầu' })).toHaveAttribute(
      'href',
      '/client/intake',
    )
    fireEvent.click(within(mobile).getByRole('link', { name: 'Đánh giá ban đầu' }))
    expect(screen.queryByRole('navigation', { name: 'Điều hướng di động' })).toBeNull()
  })

  it('therapist có điều hướng chuyên môn và tìm kiếm kho chương trình', () => {
    render(
      <MemoryRouter initialEntries={['/therapist/dashboard']}>
        <Routes>
          <Route path="/therapist/*" element={<DashboardShell role={THERAPIST_ROLE} />}>
            <Route path="courses" element={<p>Kho đã tìm</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )
    const nav = screen.getByRole('navigation', { name: 'Điều hướng chuyên môn' })
    expect(within(nav).getByRole('link', { name: 'Chương trình điều trị' })).toHaveAttribute(
      'href',
      '/therapist/courses',
    )
    expect(within(nav).getByRole('link', { name: 'Khách hàng' })).toHaveAttribute(
      'href',
      '/therapist/clients',
    )
    fireEvent.submit(screen.getByRole('search'))
    expect(screen.getByText('Kho đã tìm')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Mở menu', exact: true }))
    const mobile = screen.getByRole('navigation', { name: 'Điều hướng di động' })
    fireEvent.click(within(mobile).getByRole('link', { name: 'Lịch hẹn' }))
    expect(screen.queryByRole('navigation', { name: 'Điều hướng di động' })).toBeNull()
  })

  it.each(Object.entries(GROUPS))('nhóm "%s" có đúng các mục dự kiến', (label, expected) => {
    renderClientShell()
    expect(hrefsOf(openGroup(label))).toEqual(expected)
  })

  it('mỗi nhóm chỉ có vài mục (tối đa 4)', () => {
    renderClientShell()
    for (const label of Object.keys(GROUPS)) {
      expect(hrefsOf(openGroup(label)).length).toBeLessThanOrEqual(4)
    }
  })

  it('mỗi đích trong nav chỉ xuất hiện một lần', () => {
    renderClientShell()
    const hrefs = Object.keys(GROUPS).flatMap((label) => hrefsOf(openGroup(label)))
    expect(new Set(hrefs).size).toBe(hrefs.length)
  })
})
