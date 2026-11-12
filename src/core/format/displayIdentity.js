/**
 * @file displayIdentity — tên hiển thị duy nhất của một user cho người khác.
 *
 * Mirror của `api-cbt-portal-client/src/modules/identity/domain/displayIdentity.ts`.
 * BE là nơi quyết định — file này dùng để:
 * 1. Fallback khi response cũ đã cache trong session tab (BE chưa deploy).
 * 2. Test utility.
 *
 * ## Cấu trúc
 *
 * ```
 * Biệt danh (@mã định danh)
 * ```
 *
 * Ví dụ: `Bông (@bong-7x3k)`.
 *
 * Biệt danh CÓ THỂ trùng giữa nhiều người — mã định danh mới là thứ phân
 * biệt. Mã này unique toàn hệ thống và không chứa PII.
 */

/**
 * Dựng tên hiển thị từ biệt danh + mã định danh.
 *
 * @param {string|null|undefined} nickname - biệt danh.
 * @param {string|null|undefined} uniqueCode - mã định danh, kèm dấu `@`.
 * @returns {string} `Biệt danh (@mã)`, hoặc chỉ biệt danh nếu thiếu mã.
 */
export function formatDisplayIdentity(nickname, uniqueCode) {
  const label = nickname?.trim() || 'Người dùng'
  const code = uniqueCode?.trim()
  return code ? `${label} (${code})` : label
}

/**
 * Tên hiển thị từ một object user (shape từ API).
 *
 * Ưu tiên `displayName` do BE dựng sẵn; fallback tự dựng khi response cũ
 * (chưa có `displayName`).
 *
 * @param {{nickname?: string|null, uniqueCode?: string|null, displayName?: string|null}|null|undefined} user
 * @returns {string}
 */
export function displayNameOf(user) {
  if (!user) return 'Người dùng'
  if (user.displayName) return user.displayName
  return formatDisplayIdentity(user.nickname, user.uniqueCode)
}

/**
 * Tên hiển thị cho client trong danh sách của bác sĩ.
 *
 * Ưu tiên `displayName` → `nickname` (+ mã định danh) → `fullName` (staff) →
 * mã ẩn danh. `fullName` chỉ được dùng khi KHÔNG có biệt danh — nếu không,
 * tên thật sẽ lọt qua khiến danh tính bệnh nhân bị lộ.
 *
 * @param {{displayName?: string|null, nickname?: string|null, uniqueCode?: string|null, fullName?: string|null, anonCode?: string|null}|null|undefined} client
 * @returns {string}
 */
export function clientDisplayName(client) {
  if (!client) return 'Bệnh nhân #????'
  if (client.displayName) return client.displayName

  const nickname = client.nickname?.trim()
  if (nickname) return formatDisplayIdentity(nickname, client.uniqueCode)

  return client.fullName || client.anonCode || 'Bệnh nhân #????'
}
