/**
 * @file Roles trong hệ thống CBT Portal.
 * - ROLE_USER: người dùng tham gia tư vấn
 * - ROLE_THERAPIST: nhà trị liệu theo dõi & hỗ trợ
 *
 * Dùng cho `<RoleGuard role={ROLE_USER}>` ở router và conditional render trong UI.
 */
export const ROLE_USER = 'user'
export const ROLE_THERAPIST = 'therapist'

export const ROLES = Object.freeze([ROLE_USER, ROLE_THERAPIST])
