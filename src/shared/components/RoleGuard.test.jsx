import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { RoleGuard } from './RoleGuard'

const { useCurrentUserMock, useStoreMock } = vi.hoisted(() => ({
  useCurrentUserMock: vi.fn(),
  useStoreMock: vi.fn(),
}))

vi.mock('@/features/auth/data/useAuth', () => ({
  useCurrentUser: useCurrentUserMock,
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: useStoreMock,
}))

function renderGuard() {
  return render(
    <MemoryRouter initialEntries={['/therapist/profile']}>
      <Routes>
        <Route
          path="/therapist/profile"
          element={
            <RoleGuard {...{ role: 'therapist' }}>
              <span>Therapist profile</span>
            </RoleGuard>
          }
        />
        <Route path="/login" element={<div>Login</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RoleGuard', () => {
  it('waits for the backend session instead of trusting a cached user', () => {
    useCurrentUserMock.mockReturnValue({ isPending: true, isError: false })
    useStoreMock.mockImplementation((selector) =>
      selector({ user: { id: 'stale-id', role: 'therapist' }, clear: vi.fn() }),
    )

    renderGuard()

    expect(screen.getByText('Đang tải...')).toBeInTheDocument()
    expect(screen.queryByText('Therapist profile')).not.toBeInTheDocument()
  })

  it('redirects to login when the backend session has expired', () => {
    useCurrentUserMock.mockReturnValue({ data: null, isPending: false, isError: true })
    useStoreMock.mockImplementation((selector) => selector({ user: null, clear: vi.fn() }))

    renderGuard()

    expect(screen.getByText('Login')).toBeInTheDocument()
  })

  it('renders the route for a valid therapist session', () => {
    useCurrentUserMock.mockReturnValue({
      data: { id: 'therapist-1', role: 'therapist' },
      isPending: false,
      isError: false,
    })
    useStoreMock.mockImplementation((selector) => selector({ user: null, clear: vi.fn() }))

    renderGuard()

    expect(screen.getByText('Therapist profile')).toBeInTheDocument()
  })
})
