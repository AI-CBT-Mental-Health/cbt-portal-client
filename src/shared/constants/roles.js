/**
 * @file Roles trong hệ thống CBT Portal.
 * - ROLE_CLIENT: thân chủ (bệnh nhân) tham gia tư vấn
 * - ROLE_THERAPIST: tham vấn viên theo dõi & điều trị cho thân chủ
 * - ROLE_SUPERVISOR: giám sát viên theo dõi threads tham vấn viên
 * - ROLE_ADMIN: quản trị viên hệ thống
 *
 * Dùng cho `<RoleGuard role={ROLE_CLIENT}>` ở router và conditional render trong UI.
 */
export const ROLE_CLIENT = 'client'
export const ROLE_THERAPIST = 'therapist'
export const ROLE_SUPERVISOR = 'supervisor'
export const ROLE_ADMIN = 'admin'

/** @deprecated Giữ lại để backward compat với code cũ — alias cho ROLE_CLIENT */
export const ROLE_USER = ROLE_CLIENT

export const ROLES = Object.freeze([
  ROLE_CLIENT,
  ROLE_THERAPIST,
  ROLE_SUPERVISOR,
  ROLE_ADMIN,
])

export const ROLE_LABELS = Object.freeze({
  [ROLE_CLIENT]: 'Thân chủ',
  [ROLE_THERAPIST]: 'Tham vấn viên',
  [ROLE_SUPERVISOR]: 'Giám sát viên',
  [ROLE_ADMIN]: 'Quản trị viên',
})

export const ROLE_HOME_PATH = Object.freeze({
  [ROLE_CLIENT]: '/client/dashboard.html',
  [ROLE_THERAPIST]: '/therapist/dashboard.html',
  [ROLE_SUPERVISOR]: '/supervisor/dashboard.html',
  [ROLE_ADMIN]: '/admin/dashboard.html',
})
