/**
 * @file systemEventLink — resolver cho link của thẻ sự kiện hệ thống trong chat.
 *
 * ## VÌ SAO CẦN FILE NÀY
 *
 * Thẻ sự kiện hệ thống (giao chương trình giảng dạy / giao quiz) trước đây
 * luôn render `<Link to={message.linkTarget || '/client/curriculum'}>`, bất kể
 * người đang xem là ai. Hai lỗi nổi ra:
 *
 *  1. Nhân viên (therapist/supervisor/admin) bị đưa vào route `/client/*` —
 *     `RoleGuard` chặn → mất trắng cả màn hình.
 *  2. Seed ghi `linkTarget = '/client/sessions/sess-003'` nhưng router chỉ có
 *     path `sessions` (không có `:id`) → 404.
 *
 * ## QUY TẮC
 *
 * - `client`   → `/client/curriculum` (curriculum) | `/client/exercises` (quiz)
 * - `therapist`→ `/therapist/courses?tab=personal` | `/therapist/assignments`
 * - `supervisor`→ `/supervisor/clients`
 * - `admin`    → `/admin/courses`
 *
 * `linkTarget` chỉ được dùng khi người xem là `client` **và** nó trỏ tới
 * đúng một route client đang tồn tại (`/client/curriculum` hoặc
 * `/client/exercises`). Mọi giá trị khác (URL ngoài, route sâu hơn, route của
 * vai trò khác) bị loại bỏ → dùng route mặc định theo vai trò.
 *
 * Hàm thuần khiết (pure) để unit-test được không cần React/router.
 */

/** Route client hợp lệ — chỉ 2 route này tồn tại ở khu vực `/client`. */
const CLIENT_ROUTES = {
  curriculum: '/client/sessions',
  // Bài kiểm tra được giao đã gộp vào trang bài tập.
  quiz: '/client/sessions?tab=mine',
}

/** Route staff theo vai trò + loại sự kiện. */
const STAFF_ROUTES = {
  therapist: {
    curriculum: '/therapist/courses?tab=personal',
    quiz: '/therapist/assignments',
  },
  supervisor: {
    curriculum: '/supervisor/clients',
    quiz: '/supervisor/clients',
  },
  admin: {
    curriculum: '/admin/courses',
    quiz: '/admin/courses',
  },
}

/**
 * Chuẩn hoá `kind` về 1 trong 2 loại sự kiện đã biết.
 *
 * @param {unknown} kind
 * @returns {'curriculum'|'quiz'}
 */
function normalizeKind(kind) {
  return kind === 'quiz' ? 'quiz' : 'curriculum'
}

/**
 * `linkTarget` có hợp lệ với vai trò client không?
 *
 * Chỉ chấp nhận đúng 2 route client đang tồn tại — route sâu hơn (vd
 * `/client/sessions/sess-003`) hoặc URL ngoài đều bị từ chối.
 *
 * @param {unknown} linkTarget
 * @returns {boolean}
 */
function isAllowedClientLink(linkTarget) {
  if (typeof linkTarget !== 'string') return false
  const target = linkTarget.trim()
  if (!target.startsWith('/')) return false
  if (/^\/client\/sessions\?invitation=[a-zA-Z0-9%_-]+$/.test(target)) return true
  return (
    target === '/client/curriculum' ||
    Object.values(CLIENT_ROUTES).some((route) => route === target)
  )
}

/**
 * Resolve link cho thẻ sự kiện hệ thống.
 *
 * @param {object} params
 * @param {string} [params.kind] - 'curriculum' | 'quiz'
 * @param {string|null} [params.linkTarget] - link do backend gửi kèm
 * @param {string} [params.viewerRole] - vai trò người đang xem
 * @returns {string} đường dẫn nội bộ hợp lệ
 */
export function resolveSystemEventLink({ kind, linkTarget, viewerRole } = {}) {
  const eventKind = normalizeKind(kind)
  const role = typeof viewerRole === 'string' ? viewerRole : ''
  const session =
    typeof linkTarget === 'string' &&
    linkTarget.match(
      /^\/therapist\/clients\/([a-zA-Z0-9%_-]+)\/courses\/([a-zA-Z0-9%_-]+)\?sessionNumber=(\d+)&appointmentId=([a-zA-Z0-9%_-]+)&tab=room$/,
    )
  if (session) {
    const query = `?sessionNumber=${session[3]}&appointmentId=${session[4]}&tab=room`
    if (role === 'client') return `/client/sessions/courses/${session[2]}${query}`
    if (role === 'therapist' || role === 'supervisor')
      return `/${role}/clients/${session[1]}/courses/${session[2]}${query}`
  }
  // Durable course notices point to the exact client/course, translated for each viewer.
  const course =
    typeof linkTarget === 'string' &&
    linkTarget.match(/^\/therapist\/clients\/([a-zA-Z0-9%_-]+)\/courses\/([a-zA-Z0-9%_-]+)$/)
  if (course) {
    if (role === 'client') return `/client/sessions/courses/${course[2]}`
    if (role === 'therapist' || role === 'supervisor')
      return `/${role}/clients/${course[1]}/courses/${course[2]}`
  }

  // Client: ưu tiên link do backend gửi nếu nó trỏ tới route client thật.
  if (role === 'client') {
    if (isAllowedClientLink(linkTarget)) return linkTarget.trim()
    return CLIENT_ROUTES[eventKind]
  }

  // Staff: KHÔNG BAO GIỜ đi vào `/client/*`.
  const staffRoutes = STAFF_ROUTES[role]
  if (staffRoutes) return staffRoutes[eventKind]

  // Vai trò lạ (observer, super-admin, chưa đăng nhập…) → coi như staff.
  return STAFF_ROUTES.therapist[eventKind]
}
