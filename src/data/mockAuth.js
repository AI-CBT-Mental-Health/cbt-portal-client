/**
 * @file Mock auth — chỉ dùng cho FE-only prototype (chưa có BE).
 *
 * Lưu user vào `localStorage` key `cbt-mock-user`. Có sẵn 4 demo accounts
 * cho từng role; password bất kỳ đều accepted.
 *
 * Khi tích hợp BE thật, chỉ cần thay nội dung 4 hàm dưới đây bằng axios
 * call tới /auth/login, /auth/me, /auth/logout; phần còn lại của app không
 * cần đổi.
 */

import { ROLE_ADMIN, ROLE_CLIENT, ROLE_SUPERVISOR, ROLE_THERAPIST } from '@/shared/constants/roles'

const STORAGE_KEY = 'cbt-mock-user'

/**
 * @typedef {Object} MockUser
 * @property {string} id
 * @property {string} email
 * @property {string} fullName
 * @property {'client'|'therapist'|'supervisor'|'admin'} role
 * @property {string} [avatar]
 * @property {string} [specialty]
 */

/** @type {Record<string, MockUser>} */
const DEMO_ACCOUNTS = {
  'client@cbt.vn': {
    id: 'c-001',
    email: 'client@cbt.vn',
    fullName: 'Nguyễn Minh Anh',
    role: ROLE_CLIENT,
  },
  'therapist@cbt.vn': {
    id: 't-001',
    email: 'therapist@cbt.vn',
    fullName: 'TS. Trần Thanh Hà',
    role: ROLE_THERAPIST,
    specialty: 'Trầm cảm & Lo âu',
  },
  'supervisor@cbt.vn': {
    id: 's-001',
    email: 'supervisor@cbt.vn',
    fullName: 'PGS. Lê Hoàng Yến',
    role: ROLE_SUPERVISOR,
  },
  'admin@cbt.vn': {
    id: 'a-001',
    email: 'admin@cbt.vn',
    fullName: 'Quản trị hệ thống',
    role: ROLE_ADMIN,
  },
}

/** Lấy user hiện tại từ localStorage. */
export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

/** Lưu user vào localStorage. */
export function setCurrentUser(user) {
  if (user) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  } else {
    localStorage.removeItem(STORAGE_KEY)
  }
}

/**
 * Đăng nhập mock. Email có trong DEMO_ACCOUNTS → trả về user; password bất kỳ OK.
 * @param {string} email
 * @param {string} _password
 * @returns {Promise<MockUser>}
 */
export async function loginMock(email, _password) {
  await delay(150) // giả lập network
  const key = (email || '').trim().toLowerCase()
  const user = DEMO_ACCOUNTS[key]
  if (!user) {
    throw new Error(
      'Email không tồn tại. Thử: client@cbt.vn, therapist@cbt.vn, supervisor@cbt.vn, admin@cbt.vn',
    )
  }
  setCurrentUser(user)
  return user
}

/** Đăng xuất. */
export function logoutMock() {
  setCurrentUser(null)
}

/**
 * Đăng ký mock — tạo user mới với role client hoặc therapist.
 * @param {{email: string, fullName: string, role: 'client'|'therapist'}} payload
 * @returns {Promise<MockUser>}
 */
export async function registerMock(payload) {
  await delay(200)
  const email = (payload.email || '').trim().toLowerCase()
  if (!email || !payload.fullName) {
    throw new Error('Vui lòng nhập email và họ tên')
  }
  if (DEMO_ACCOUNTS[email] || getCurrentUser()?.email === email) {
    throw new Error('Email đã tồn tại trong hệ thống')
  }
  const user = {
    id: `${payload.role === ROLE_THERAPIST ? 't' : 'c'}-${Date.now()}`,
    email,
    fullName: payload.fullName,
    role: payload.role,
    specialty: payload.specialty,
  }
  setCurrentUser(user)
  return user
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
