/**
 * @file clientDossier — ghép dữ liệu rải rác của 1 bệnh nhân thành 1 "hồ sơ".
 *
 * VÌ SAO CẦN MODULE NÀY:
 * Thông tin của bệnh nhân nằm ở 4 nguồn khác nhau — `clients.json` (hồ sơ),
 * `schedule.json` (buổi học đã diễn ra), `quiz-assignments.json` (bài đã giao)
 * và `moods.json` (nhật ký cảm xúc). Drawer chi tiết cần tất cả, nhưng việc
 * ghép phải nằm ở domain chứ không ở component: (1) test được không cần DOM,
 * (2) 2 chỗ khác nhau cũng cần cùng cách tính.
 *
 * Pure module: không import React, không đọc network. Mọi hàm trả object MỚI.
 *
 * LƯU Ý ID: id đã thống nhất sau khi BE seed bằng `IdResolver`, nên so sánh
 * trực tiếp `===` thay cho `isSameClient`/`isSameCounselor` của `idBridge`.
 * Fallback khớp theo `clientName` vẫn giữ vì vài buổi hẹn seed không có
 * `clientId` (buổi intake).
 */

import {
  SEVERITY,
  clientSeverity,
  needsSafetyWatch,
  severityFromScore,
} from '@/shared/constants/severity'

/**
 * Trạng thái PHQ-9 theo điểm (thang 0-27).
 *
 * Mỏng: giữ lại hàm này cho code cũ, nhưng logic đã chuyển sang
 * `shared/constants/severity.js` để chỉ có 1 nguồn ngưỡng.
 *
 * @param {number} score
 * @returns {string}
 */
export function phq9Band(score) {
  return severityFromScore(score)
}

/**
 * Buổi học của 1 bệnh nhân, mới nhất trước.
 *
 * Fallback khớp theo `clientName` vì vài buổi hẹn seed (buổi intake) không có
 * `clientId`; các buổi có `clientId` thì so trực tiếp — id đã thống nhất.
 *
 * @param {object[]} sessions
 * @param {object} client
 * @returns {object[]}
 */
export function sessionsForClient(sessions, client) {
  if (!client) return []
  return (sessions || [])
    .filter((s) => {
      if (s.clientId) return s.clientId === client.id
      return s.clientName === client.fullName
    })
    .slice()
    .sort((a, b) => new Date(b.scheduledAt) - new Date(a.scheduledAt))
}

/**
 * Bài tập/quiz đã giao cho bệnh nhân, mới nhất trước.
 *
 * @param {object[]} assignments
 * @param {object} client
 * @returns {object[]}
 */
export function assignmentsForClient(assignments, client) {
  if (!client) return []
  return (assignments || [])
    .filter((a) => a.clientId === client.id || a.clientName === client.fullName)
    .slice()
    .sort((a, b) => new Date(b.assignedAt || 0) - new Date(a.assignedAt || 0))
}

/**
 * Cảnh báo rủi ro cho hồ sơ — luận lâm sàng, không chẩn đoán.
 *
 * Nguyên tắc "Mental Health First": chỉ nêu điều cần lưu ý, không kết luận
 * và luôn kèm hành động cụ thể cho tham vấn viên.
 *
 * @param {object} client
 * @param {object[]} sessions
 * @param {object[]} assignments
 * @param {Date} [now]
 * @returns {{level: 'danger'|'warning'|'info'|'ok', items: {id: string, text: string}[]}}
 */
export function buildRiskFlags(client, sessions = [], assignments = [], now = new Date()) {
  const items = []
  const band = clientSeverity(client)
  const score = Number(client?.phq9Score)

  // Dùng `needsSafetyWatch` + `clientSeverity` thay vì so sánh chuỗi thủ công:
  // trường `severity` trong JSON dùng gạch ngang (`moderately-severe`) còn
  // module scoring dùng gạch dưới, nên so sánh trực tiếp từng bỏ qua ca nặng.
  if (needsSafetyWatch(client)) {
    items.push({
      id: 'phq9-high',
      text: `PHQ-9 ${Number.isFinite(score) ? score : '?'}/27 ở mức ${band === SEVERITY.SEVERE ? 'nặng' : 'trầm cảm vừa–nặng'} — cần theo dõi an toàn ở mỗi buổi.`,
    })
  }

  // Không gặp lại > 21 ngày: dấu hiệu bỏ trị liệu.
  const last = sessions.find((s) => s.status !== 'cancelled')
  if (last?.scheduledAt) {
    const days = Math.floor((now - new Date(last.scheduledAt)) / 86400000)
    if (days > 21) {
      items.push({
        id: 'inactive',
        text: `Đã ${days} ngày chưa có buổi học. Cân nhắc liên hệ chủ động trước khi bệnh nhân tự rút lui.`,
      })
    }
  } else {
    items.push({
      id: 'no-session',
      text: 'Chưa có buổi học nào được ghi nhận trên lịch.',
    })
  }

  // Bài quá hạn.
  const overdue = assignments.filter(
    (a) => a.status !== 'completed' && a.dueDate && new Date(a.dueDate) < now,
  )
  if (overdue.length > 0) {
    items.push({
      id: 'overdue',
      text: `${overdue.length} bài tập đã quá hạn chưa nộp — nhắc nhở trong buổi tới.`,
    })
  }

  // PHQ-9 từ 15 trở lên (vừa–nặng hoặc nặng) đều cần can thiệp an toàn tích cực
  // ở mỗi buổi, nên xếp ngang hàng "danger" chứ không phải chỉ "cảnh báo".
  const level =
    needsSafetyWatch(client) || overdue.length > 0
      ? 'danger'
      : items.length > 0 ? 'warning'
        : 'ok'

  return { level, items }
}

/**
 * Dựng toàn bộ hồ sơ hiển thị trong Drawer.
 *
 * @param {object} params
 * @param {object} params.client
 * @param {object[]} [params.sessions]
 * @param {object[]} [params.assignments]
 * @param {object[]} [params.myCourses]
 * @param {object[]} [params.curricula]
 * @param {Date} [params.now]
 * @returns {object|null}
 */
export function buildClientDossier({ client, sessions, assignments, curricula }, now = new Date()) {
  if (!client) return null
  const mySessions = sessionsForClient(sessions, client)
  const myAssignments = assignmentsForClient(assignments, client)

  const done = myAssignments.filter((a) => a.status === 'completed')
  const avgScore = done.length
    ? Math.round(done.reduce((s, a) => s + (Number(a.score) || 0), 0) / done.length)
    : null

  return {
    client,
    phq9Band: phq9Band(client.phq9Score),
    /** Mức độ đã chuẩn hoá + đã đối chiếu với điểm PHQ-9. */
    severity: clientSeverity(client),
    sessions: mySessions,
    assignments: myAssignments,
    completedCount: done.length,
    avgScore,
    risk: buildRiskFlags(client, mySessions, myAssignments, now),
    /** Buổi học đang gắn với course nào + số buổi thứ mấy. */
    lastSession: mySessions[0] || null,
    courses: (curricula || []).filter((c) =>
      mySessions.some((s) => s.courseId && (s.courseId === c.id || s.courseId === c.shortTitle)),
    ),
  }
}
