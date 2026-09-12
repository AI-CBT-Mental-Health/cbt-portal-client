/**
 * @file Layout cho các trang auth (/login, /register) — KHÔNG có header user,
 * KHÔNG bị redirect về /login khi chưa auth.
 *
 * Tách khỏi `AppShell` trong `router.jsx` để giải quyết vấn đề AppShell ép mọi
 * route về /login (xem git history, commit trước đó).
 */
import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return <Outlet />
}
