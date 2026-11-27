import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { DashboardShell } from './DashboardShell'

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
  'Đánh giá': ['/client/intake', '/client/screening', '/client/mood'],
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

describe('DashboardShell — client top nav', () => {
  it('chia thành 3 nhóm và không hiển thị Bài viết trên header', () => {
    renderClientShell()
    const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' })
    expect(within(nav).getAllByRole('button', { expanded: false })).toHaveLength(3)
    expect(within(nav).getByRole('link', { name: /Bảng điều khiển/ })).toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: 'Bài viết' })).toBeNull()
    expect(within(nav).queryByRole('link', { name: 'Bài tập & ôn tập' })).toBeNull()
    expect(within(nav).queryByRole('button', { name: 'Thực hành CBT' })).toBeNull()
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
