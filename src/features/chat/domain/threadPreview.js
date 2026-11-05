/**
 * @file threadPreview — format preview tin nhắn cuối trong hộp thư.
 *
 * Hàm thuần để unit-test được không cần React.
 */

/**
 * Vai trò người xem (từ `useAuthStore`) → vai trò người gửi tương ứng.
 *
 * `admin` không có vai trò gửi riêng → trả `null` (coi như observer, không
 * prefix "Bạn: ").
 *
 * @param {string|null|undefined} viewerRole
 * @returns {'client'|'counselor'|'supervisor'|null}
 */
export function viewerSenderRole(viewerRole) {
  switch (viewerRole) {
    case 'client':
      return 'client'
    case 'therapist':
    case 'counselor':
      return 'counselor'
    case 'supervisor':
      return 'supervisor'
    default:
      return null
  }
}

/**
 * Tin nhắn cuối có do chính người xem gửi không?
 *
 * @param {object} params
 * @param {string|null|undefined} params.lastMessageSenderRole
 * @param {string|null|undefined} params.viewerRole
 * @returns {boolean}
 */
export function isOwnLastMessage({ lastMessageSenderRole, viewerRole } = {}) {
  const role = viewerSenderRole(viewerRole)
  if (!role) return false
  return lastMessageSenderRole === role
}

/**
 * Prefix cho preview: 'Bạn: ' khi tin cuối do người xem gửi.
 *
 * @param {object} params
 * @param {string|null|undefined} params.lastMessageSenderRole
 * @param {string|null|undefined} params.viewerRole
 * @returns {string}
 */
export function previewPrefix({ lastMessageSenderRole, viewerRole } = {}) {
  return isOwnLastMessage({ lastMessageSenderRole, viewerRole }) ? 'Bạn: ' : ''
}
