import { createBrowserRouter, Navigate } from 'react-router-dom'

import { LoginPage, RegisterPage } from '@/features/auth'
import { IntakePage, SessionRoomPage } from '@/features/session'
import HomePage from '@/pages/HomePage'
import NotFoundPage from '@/pages/NotFoundPage'
import TherapistDashboardPage from '@/pages/therapist/TherapistDashboardPage'
import UserDashboardPage from '@/pages/user/UserDashboardPage'
import { AppShell } from '@/shared/components/AppShell'
import { RoleGuard } from '@/shared/components/RoleGuard'
import { ROLE_THERAPIST, ROLE_USER } from '@/shared/constants/roles'

/**
 * Data router: mọi route khai báo tập trung ở đây.
 * - Public: /, /login, /register
 * - User: /user, /session/new, /session/:sessionId
 * - Therapist: /therapist
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },

      {
        path: 'user',
        element: (
          <RoleGuard role={ROLE_USER}>
            <UserDashboardPage />
          </RoleGuard>
        ),
      },
      {
        path: 'session/new',
        element: (
          <RoleGuard role={ROLE_USER}>
            <IntakePage />
          </RoleGuard>
        ),
      },
      {
        path: 'session/:sessionId',
        element: (
          <RoleGuard role={ROLE_USER}>
            <SessionRoomPage />
          </RoleGuard>
        ),
      },

      {
        path: 'therapist',
        element: (
          <RoleGuard role={ROLE_THERAPIST}>
            <TherapistDashboardPage />
          </RoleGuard>
        ),
      },

      { path: '404', element: <NotFoundPage /> },
      { path: '*', element: <Navigate to="/404" replace /> },
    ],
  },
])
