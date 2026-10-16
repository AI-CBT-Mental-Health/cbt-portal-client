/**
 * @file User factory — sinh email + password unique cho mỗi test run.
 *
 * Vì globalSetup reset DB trước mỗi test suite, email chỉ cần unique trong
 * 1 lần chạy. Dùng timestamp + random suffix cho chắc (tránh collision nếu
 * test chạy lại mà không reset).
 *
 * Convention email: `<role-prefix>+<timestamp>.<rand>@cbt-e2e.local` — dùng
 * domain `.local` để tránh gửi mail ngoài ý muốn nếu BE có tích hợp email.
 *
 * Password: hardcode `E2E_Test@123` (đủ mạnh cho zod validation).
 */

import { randomBytes } from 'node:crypto'

const PASSWORD = 'E2E_Test@123'

/**
 * @param {'client'|'therapist'|'supervisor'|'admin'} role
 * @returns {{ fullName: string, email: string, password: string }}
 */
export function makeUser(role) {
  const ts = Date.now()
  const rand = randomBytes(2).toString('hex') // 4 ký tự
  const prefix = role === 'client' ? 'client' : role === 'therapist' ? 'tv' : role
  return {
    fullName: roleFullName(role),
    email: `${prefix}-${ts}-${rand}@cbt-e2e.local`,
    password: PASSWORD,
  }
}

function roleFullName(role) {
  switch (role) {
    case 'client':
      return 'Nguyễn Khách Hàng'
    case 'therapist':
      return 'Trần Tư Vấn Viên'
    case 'supervisor':
      return 'Lê Giám Sát'
    case 'admin':
      return 'Phạm Quản Trị'
    default:
      return 'Test User'
  }
}

export { PASSWORD }
