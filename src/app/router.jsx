/**
 * @file Router tối giản — chỉ 2 layouts + ~10 route. Mọi UI nghiệp vụ nằm
 * trong public/*.html (HTML tĩnh), React chỉ giữ shell + role guard.
 *
 * Layout:
 * - Public (no AppShell): /, /about, /contact, /login, /register
 * - Protected (AppShell theo role): /client/*, /therapist/*, /supervisor/*, /admin/*
 * - 404: *
 */
import { createBrowserRouter, Navigate } from 'react-router-dom'

import { AppShell } from '@/shared/components/AppShell'
import { AuthLayout } from '@/shared/components/AuthLayout'
import { HtmlRedirect } from '@/shared/components/HtmlRedirect'
import { RoleGuard } from '@/shared/components/RoleGuard'
import {
  ROLE_ADMIN,
  ROLE_CLIENT,
  ROLE_SUPERVISOR,
  ROLE_THERAPIST,
} from '@/shared/constants/roles'

export const router = createBrowserRouter([
  // ====== Public landing pages (no shell) ======
  { path: '/', element: <HtmlRedirect htmlPath="/home.html" title="CBT Portal" /> },
  { path: '/about', element: <HtmlRedirect htmlPath="/about.html" title="Giới thiệu - CBT Portal" /> },
  { path: '/contact', element: <HtmlRedirect htmlPath="/contact.html" title="Liên hệ - CBT Portal" /> },
  { path: '/counselors', element: <HtmlRedirect htmlPath="/counselors/index.html" title="Danh sách tham vấn viên" /> },
  { path: '/articles', element: <HtmlRedirect htmlPath="/articles.html" title="Bài viết CBT - CBT Portal" /> },

  // ====== Auth pages (AuthLayout - no header) ======
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <HtmlRedirect htmlPath="/login.html" title="Đăng nhập - CBT Portal" /> },
      { path: '/register', element: <HtmlRedirect htmlPath="/register.html" title="Đăng ký - CBT Portal" /> },
    ],
  },

  // ====== Protected routes - mỗi role có AppShell riêng ======
  {
    path: '/client/*',
    element: (
      <RoleGuard role={ROLE_CLIENT}>
        <AppShell role={ROLE_CLIENT} />
      </RoleGuard>
    ),
  },
  {
    path: '/therapist/*',
    element: (
      <RoleGuard role={ROLE_THERAPIST}>
        <AppShell role={ROLE_THERAPIST} />
      </RoleGuard>
    ),
  },
  {
    path: '/supervisor/*',
    element: (
      <RoleGuard role={ROLE_SUPERVISOR}>
        <AppShell role={ROLE_SUPERVISOR} />
      </RoleGuard>
    ),
  },
  {
    path: '/admin/*',
    element: (
      <RoleGuard role={ROLE_ADMIN}>
        <AppShell role={ROLE_ADMIN} />
      </RoleGuard>
    ),
  },

  // ====== 404 ======
  { path: '/404', element: <HtmlRedirect htmlPath="/404.html" title="Không tìm thấy trang" /> },
  { path: '*', element: <Navigate to="/404" replace /> },
])
