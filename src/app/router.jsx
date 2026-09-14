/**
 * @file Data router: mọi route khai báo tập trung ở đây. Mount trong
 * `src/app/App.jsx` qua `<RouterProvider router={router} />`.
 *
 * Layout chia 2 nhánh:
 * - `<AuthLayout>`: /login, /register — KHÔNG header user, không redirect về /login.
 * - `<AppShell>`:   mọi route khác (có header, auth check, RoleGuard bên trong).
 *
 * - Public:   /, /login, /register
 * - User:     /user, /session/new, /session/:sessionId
 * - Therapist: /therapist
 *
 * Khi thêm route mới, chọn đúng nhánh layout theo bảng trong README.md
 * (mục "Layout routing — TẠI SAO CÓ 2 LAYOUT").
 */
import { createBrowserRouter, Navigate } from 'react-router-dom'

import { LoginPage, RegisterPage } from '@/features/auth'
import { MatchingIntakePage, TherapistRecommendationsPage } from '@/features/matching'
import { IntakePage, SessionRoomPage } from '@/features/session'
import HomePage from '@/pages/HomePage'
import NotFoundPage from '@/pages/NotFoundPage'
import TherapistDashboardPage from '@/pages/therapist/TherapistDashboardPage'
import UserDashboardPage from '@/pages/user/UserDashboardPage'
import { AppShell } from '@/shared/components/AppShell'
import { AuthLayout } from '@/shared/components/AuthLayout'
import { RoleGuard } from '@/shared/components/RoleGuard'
import { ROLE_THERAPIST, ROLE_USER } from '@/shared/constants/roles'

export const router = createBrowserRouter([
  // Nhánh public/auth: KHÔNG bọc AppShell để tránh redirect về /login.
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },

  // Nhánh app: bọc AppShell (header + auth check).
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },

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
        path: 'match/intake',
        element: (
          <RoleGuard role={ROLE_USER}>
            <MatchingIntakePage />
          </RoleGuard>
        ),
      },
      {
        path: 'match/recommendations',
        element: (
          <RoleGuard role={ROLE_USER}>
            <TherapistRecommendationsPage />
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
