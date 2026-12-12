/**
 * @file threadParticipants — tên hiển thị và quyền theo vai trò trong 1 thread.
 *
 * BE (`serializeThreadFor`) trả `clientName` cho nhân viên (bác sĩ / giám sát
 * / admin), `null` cho client; `access` = 'member' | 'observer'. Các hàm ở đây
 * chỉ đọc shape đó — không tự quyết quyền, server vẫn là nơi kiểm tra.
 *
 * ## Tên trong hộp chat
 *
 * `clientName` / `counselorName` / `supervisorName` là BIỆT DANH (nickname) do
 * chính người dùng đặt — BE không bao giờ trả tên pháp lý cho hộp chat. Vì vậy
 * fallback ở đây phải là nhãn chức danh / alias, TUYỆT ĐỐI không phải tên thật.
 */
import { formatAlias } from './aliasFormat.js'

const FALLBACK_COUNSELOR = 'Tham vấn viên'
const FALLBACK_SUPERVISOR = 'Giám sát viên'

/** Tên client cho nhân viên: biệt danh nếu có, không thì alias ẩn danh.
 *
 * Tên khác `clientDisplayName` ở `@/core/format/displayIdentity` (nhận object
 * *client*) — hàm này nhận object *thread*. Đổi tên để tránh nhập nhằng.
 */
export function threadClientName(thread) {
  return thread?.clientName || formatAlias(thread?.clientAlias)
}

/** Supervisor/admin đang xem thread chăm sóc không phải của mình (chỉ đọc). */
export function isObserverThread(thread) {
  return thread?.access === 'observer'
}

/**
 * Người nhận cuộc gọi khi `userId` bấm gọi. Thread chỉ có 2 phía trò chuyện:
 * client ↔ bác sĩ (care) hoặc client ↔ giám sát viên (supervision).
 * `null` nếu user không phải thành viên (observer / người ngoài).
 */
export function callPeerOf(thread, userId) {
  if (!thread || !userId || isObserverThread(thread)) return null
  const staffId = thread.kind === 'supervision' ? thread.supervisorId : thread.counselorId
  if (userId === thread.clientId) return staffId ?? null
  if (userId === staffId) return thread.clientId
  return null
}

/** Tên phía bên kia của cuộc trò chuyện, nhìn từ `userId`. */
export function peerDisplayName(thread, userId) {
  if (userId === thread?.clientId) {
    return thread.kind === 'supervision'
      ? thread.supervisorName || FALLBACK_SUPERVISOR
      : thread.counselorName || FALLBACK_COUNSELOR
  }
  return threadClientName(thread)
}

/**
 * Ảnh đại diện của phía bên kia, nhìn từ `userId` — cùng quy tắc với
 * `peerDisplayName`. Trả `null` khi người đó chưa đặt avatar; UI tự vẽ chữ
 * cái đầu thay thế.
 */
export function peerAvatar(thread, userId) {
  if (!thread) return null
  if (userId === thread.clientId) {
    return thread.kind === 'supervision' ? thread.supervisorAvatar : thread.counselorAvatar
  }
  return thread.clientAvatar
}

/** Tên người gửi 1 tin nhắn — dùng khi observer xem hội thoại của 2 người khác. */
export function senderDisplayName(message, thread) {
  switch (message?.senderRole) {
    case 'client':
      return threadClientName(thread)
    case 'counselor':
      return thread?.counselorName || FALLBACK_COUNSELOR
    case 'supervisor':
      return thread?.supervisorName || FALLBACK_SUPERVISOR
    default:
      return ''
  }
}

/** Ảnh người gửi — cặp với `senderDisplayName` cho chế độ quan sát. */
export function senderAvatar(message, thread) {
  switch (message?.senderRole) {
    case 'client':
      return thread?.clientAvatar ?? null
    case 'counselor':
      return thread?.counselorAvatar ?? null
    case 'supervisor':
      return thread?.supervisorAvatar ?? null
    default:
      return null
  }
}
