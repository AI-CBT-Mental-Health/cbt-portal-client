/**
 * @file Auth helper — login + register + logout từ POM.
 *
 * Centralize để test không phải tự khởi tạo POM. Cho phép truyền page hoặc
 * context, tùy cách dùng.
 */

import { RegisterPage } from '../pages/register.page.js'
import { LoginPage } from '../pages/login.page.js'

/** Đăng ký tài khoản mới qua UI (form /register). */
export async function registerUser(page, { fullName, email, password, role, specialty }) {
  const reg = new RegisterPage(page)
  await reg.goto()
  await reg.register({ fullName, email, password, role, specialty })
  // Sau register, page tự redirect về dashboard role.
  return { fullName, email, password, role }
}

/** Đăng nhập qua form /login. */
export async function loginUser(page, { email, password, role }) {
  const login = new LoginPage(page)
  await login.goto()
  await login.login(email, password, role)
}

/** Logout — clear cookie + localStorage. */
export async function logout(page) {
  await page.context().clearCookies()
  await page.evaluate(() => {
    try {
      localStorage.clear()
      sessionStorage.clear()
    } catch {
      // ignore
    }
  })
}
