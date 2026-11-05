/**
 * @file presence — helper thuần cho trạng thái online của người bên kia.
 *
 * Backend trả `peers[]` (mọi thành viên thread trừ người xem) kèm
 * `{ userId, role, online, lastSeenAt }`. FE cần:
 *
 *  1. Chọn đúng 1 peer theo vai trò người xem.
 *  2. Diễn giải `online` + `lastSeenAt` thành nhãn tiếng Việt.
 *
 * Tách ra file thuần để unit-test không cần React.
 */

/**
 * @typedef {Object} PresencePeer
 * @property {string} userId
 * @property {string} role
 * @property {boolean} online
 * @property {string|null} lastSeenAt
 */

/**
 * @typedef {Object} PresenceInfo
 * @property {boolean} online
 * @property {string|null} lastSeenAt
 */

/**
 * Chọn peer hiển thị trạng thái cho người đang xem.
 *
 * Quy tắc:
 *  - Client → thấy bác sĩ (`counselor`) hoặc giám sát viên (`supervisor`).
 *  - Nhân viên → thấy bệnh nhân (`client`).
 *  - Observer (supervisor/admin quan sát) → ưu tiên bác sĩ, không có thì
 *    lấy peer đầu tiên.
 *
 * @param {object} params
 * @param {PresencePeer[]} params.peers
 * @param {string} [params.viewerRole]
 * @param {string} [params.currentUserId]
 * @returns {PresencePeer|null}
 */
export function pickPeerPresence({ peers, viewerRole, currentUserId } = {}) {
  const list = Array.isArray(peers) ? peers.filter((p) => p && p.userId) : []
  if (list.length === 0) return null

  const others = currentUserId ? list.filter((p) => p.userId !== currentUserId) : list
  const candidates = others.length > 0 ? others : list

  if (viewerRole === 'client') {
    return (
      candidates.find((p) => p.role === 'counselor') ??
      candidates.find((p) => p.role === 'supervisor') ??
      candidates[0]
    )
  }

  // Nhân viên + observer → ưu tiên bệnh nhân, observer thì ưu tiên bác sĩ.
  if (viewerRole === 'supervisor' || viewerRole === 'admin') {
    const client = candidates.find((p) => p.role === 'client')
    if (client) return client
    return candidates.find((p) => p.role === 'counselor') ?? candidates[0]
  }

  return candidates.find((p) => p.role === 'client') ?? candidates[0]
}

/**
 * Định dạng "Hoạt động X phút/giờ trước" cho 1 mốc thời gian.
 *
 * @param {string} lastSeenAt ISO string
 * @param {number} [now] — thời điểm hiện tại (ms), mặc định `Date.now()`
 * @returns {string}
 */
export function formatLastSeen(lastSeenAt, now = Date.now()) {
  if (!lastSeenAt) return ''
  const ts = Date.parse(lastSeenAt)
  if (!Number.isFinite(ts)) return ''

  const diffMs = Math.max(0, now - ts)
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return 'vừa xong'
  if (minutes < 60) return `${minutes} phút trước`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(hours / 24)
  return `${days} ngày trước`
}

/**
 * Nhãn trạng thái hiển thị trong header.
 *
 * - online → 'Đang hoạt động'
 * - offline + có `lastSeenAt` → 'Hoạt động X phút/giờ trước'
 * - offline + không có `lastSeenAt` → 'Ngoại tuyến'
 *
 * @param {PresenceInfo|null|undefined} presence
 * @param {number} [now]
 * @returns {string}
 */
export function formatPresenceLabel(presence, now = Date.now()) {
  if (!presence) return 'Ngoại tuyến'
  if (presence.online) return 'Đang hoạt động'
  const lastSeen = formatLastSeen(presence.lastSeenAt, now)
  return lastSeen ? `Hoạt động ${lastSeen}` : 'Ngoại tuyến'
}
