/**
 * @file enrollmentContext — pure domain logic, no React/axios.
 *
 * Xác định "bệnh nhân này đang chữa trị chương trình nào, đang ở buổi nào" để
 * giao bài tập đúng chỗ. Đây là nền cho quy tắc:
 *
 *   Bài tập giao cho từng bệnh nhân ở từng buổi — không gán sẵn trong giáo trình
 *   (xem `./homeworkPolicy.js`).
 *
 * NGUỒN DỮ LIỆU (theo thứ tự ưu tiên):
 *   1. `client.enrolledCourseId` — trường nghiệp vụ, nguồn sự thật khi có backend.
 *   2. Suy ra từ lịch: `courseId` xuất hiện nhiều nhất trong các buổi hẹn của
 *      bệnh nhân (lịch là nơi bác sĩ thật sự đã hẹn khóa nào cho ai).
 *   3. `null` — bệnh nhân mới, chưa gán chương trình → để bác sĩ chọn tay.
 *
 * Buổi hiện tại = `sessionNumber` của buổi hẹn đang mở (schedule đã có sẵn).
 *
 * LƯU Ý ID: trước đây file này gọi `isSameClient` / `curriculumIdForCourseId`
 * từ `@/core/idBridge` để gộp 3 hệ id của mock data (`c-001` vs `client-001`,
 * `depression-cbt` vs `curriculum-depression-001`). Nay BE đã gom về 1 id
 * thống nhất qua `IdResolver` và dịch slug `courseId` ngay ở route, nên so
 * sánh trực tiếp `===` là đúng — giữ shim chỉ che lỗi so khớp sai.
 */

/**
 * Buổi hẹn của 1 bệnh nhân, mới nhất trước.
 * @param {object[]} sessions - tất cả buổi hẹn
 * @param {string} clientId
 * @returns {object[]}
 */
export function sessionsOfClient(sessions, clientId) {
  if (!clientId) return []
  return (sessions || [])
    .filter((s) => s.clientId === clientId)
    .sort((a, b) => new Date(a.scheduledAt || 0) - new Date(b.scheduledAt || 0))
}

/**
 * Suy ra chương trình giảng dạy của bệnh nhân từ lịch hẹn: lấy `courseId` xuất hiện nhiều nhất.
 *
 * Bỏ qua buổi chưa gán khoá (ví dụ buổi intake của bệnh nhân mới).
 *
 * @param {object[]} sessions - tất cả buổi hẹn
 * @param {string} clientId
 * @returns {string|null} `courseId` (đã là id curriculum thật) hoặc null
 */
export function inferCourseIdFromSchedule(sessions, clientId) {
  const counts = new Map()
  for (const s of sessionsOfClient(sessions, clientId)) {
    if (s.courseId) counts.set(s.courseId, (counts.get(s.courseId) || 0) + 1)
  }
  if (counts.size === 0) return null
  // `Map` giữ thứ tự chèn; sort theo count giảm dần, hoà thì khoá xuất hiện sớm
  // hơn thắng (đồng nhất với thứ tự thời gian).
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
}

/**
 * Curriculum mà bệnh nhân đang chữa trị.
 *
 * @param {object} params
 * @param {object} params.client - bệnh nhân (có thể undefined)
 * @param {object[]} [params.sessions] - tất cả buổi hẹn
 * @param {object[]} [params.curricula] - danh sách curriculum
 * @returns {{
 *   curriculum: object|null,
 *   courseId: string|null,
 *   sessionNumber: number|null,
 *   source: 'enrolledCourseId'|'schedule'|null,
 * }}
 */
export function resolveEnrolledCurriculum({ client, sessions, curricula }) {
  const list = curricula || []

  // 1. Field nghiệp vụ — ưu tiên cao nhất.
  if (client?.enrolledCourseId) {
    const curriculum = list.find((c) => c.id === client.enrolledCourseId) || null
    if (curriculum) {
      return {
        curriculum,
        courseId: client.enrolledCourseId,
        sessionNumber: null,
        source: 'enrolledCourseId',
      }
    }
  }

  // 2. Suy ra từ lịch hẹn. BE đã dịch `courseId` sang id curriculum thật.
  const scheduleCourseId = inferCourseIdFromSchedule(sessions, client?.id)
  if (scheduleCourseId) {
    const curriculum = list.find((c) => c.id === scheduleCourseId) || null
    if (curriculum) {
      return { curriculum, courseId: curriculum.id, sessionNumber: null, source: 'schedule' }
    }
  }

  // 3. Chưa rõ → để bác sĩ chọn.
  return { curriculum: null, courseId: null, sessionNumber: null, source: null }
}

/**
 * Buổi hẹn đang mở → (curriculum, sessionNumber) để giao bài tập, không cần chọn tay.
 *
 * Đây là đường chính khi bác sĩ bấm "Soạn & giao bài tập" ngay trên lịch: buổi
 * hẹn đã mang sẵn `courseId` + `sessionNumber`, nên bài tập tự động bám đúng
 * chương trình và đúng buổi đang chữa trị.
 *
 * @param {object} params
 * @param {object} params.session - buổi hẹn đang xem
 * @param {object[]} [params.curricula]
 * @returns {{
 *   curriculum: object|null,
 *   courseId: string|null,
 *   sessionNumber: number|null,
 *   source: 'schedule'|'enrolledCourseId'|null,
 * }}
 */
export function resolveFromScheduleSession({ session, curricula }) {
  if (!session?.courseId) {
    return { curriculum: null, courseId: null, sessionNumber: null, source: null }
  }
  const curriculum = (curricula || []).find((c) => c.id === session.courseId) || null
  const sessionNumber = Number.isFinite(session.sessionNumber) && session.sessionNumber > 0
    ? session.sessionNumber
    : null
  return {
    curriculum,
    courseId: curriculum ? curriculum.id : null,
    sessionNumber,
    source: curriculum ? 'schedule' : null,
  }
}

/**
 * Tất cả chương trình 1 bệnh nhân có thể đang học, kèm buổi hiện tại.
 *
 * Dùng cho dropdown 2 cấp trong wizard giao bài tập: chọn chương trình giảng dạy → chọn buổi.
 * Nếu bệnh nhân có nhiều khoá trong lịch, trả về tất cả để bác sĩ chọn đúng;
 * khoá chính (đang trị) đứng đầu và được đánh dấu.
 *
 * @param {object} params
 * @param {object} params.client
 * @param {object[]} [params.sessions]
 * @param {object[]} [params.curricula]
 * @returns {Array<{curriculum: object, courseId: string, sessionNumber: number|null, primary: boolean}>}
 */
export function listClientEnrollments({ client, sessions, curricula }) {
  const list = curricula || []
  const clientSessions = sessionsOfClient(sessions, client?.id)

  // Gom courseId theo số buổi đã hẹn (đã sort tăng dần thời gian → buổi cuối là
  // buổi đang chữa trị của khoá đó).
  const byCourse = new Map()
  for (const s of clientSessions) {
    if (!s.courseId) continue
    const entry = byCourse.get(s.courseId) || { count: 0, lastSession: null }
    entry.count += 1
    if (
      entry.lastSession == null ||
      new Date(s.scheduledAt || 0) >= new Date(entry.lastSession.scheduledAt || 0)
    ) {
      entry.lastSession = s
    }
    byCourse.set(s.courseId, entry)
  }

  const rows = []
  for (const [courseId, entry] of byCourse) {
    const curriculum = list.find((c) => c.id === courseId)
    if (!curriculum) continue
    const num = entry.lastSession?.sessionNumber
    rows.push({
      curriculum,
      courseId: curriculum.id,
      sessionNumber: Number.isFinite(num) && num > 0 ? num : null,
      sessionCount: entry.count,
      primary: false,
    })
  }

  // Field nghiệp vụ luôn đứng đầu dù không có trong lịch.
  if (client?.enrolledCourseId) {
    const curriculum = list.find((c) => c.id === client.enrolledCourseId)
    if (curriculum) {
      rows.unshift({
        curriculum,
        courseId: curriculum.id,
        sessionNumber: null,
        sessionCount: 0,
        primary: true,
      })
    }
  }

  // Khoá chính = nhiều buổi hẹn nhất. Hoà thì khoá đứng trước trong `rows`
  // thắng — `rows` đã sort theo thứ tự thời gian nên đây là khoá "lâu hơn".
  let primaryId = rows.find((r) => r.primary)?.courseId || null
  if (!primaryId) {
    const maxCount = Math.max(...rows.map((r) => r.sessionCount), 0)
    primaryId = rows.find((r) => r.sessionCount === maxCount && r.sessionCount > 0)?.courseId || null
  }

  return rows.map((r) => ({ ...r, primary: r.courseId === primaryId }))
}
