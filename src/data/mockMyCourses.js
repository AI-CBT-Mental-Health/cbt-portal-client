/**
 * @file Mock "My Courses" — localStorage-backed list of curricula cloned by therapist.
 *
 * Pattern: similar to mockAuth.js. Khi có BE thật, thay nội dung 4 hàm bên dưới
 * bằng axios call tới /therapist/my-courses/*; phần UI không cần đổi.
 */

const STORAGE_KEY = 'cbt-my-courses'

/** Lấy toàn bộ "my courses" của user hiện tại (mock: global). */
export function getMyCourses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw)
  } catch {
    return []
  }
}

/** Lưu danh sách vào localStorage. */
function setMyCourses(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

/**
 * Clone một curriculum (từ Library) thành "my course".
 * @param {object} source - curriculum object từ Library
 * @returns {object} myCourse mới được tạo
 */
export function cloneCurriculum(source) {
  const list = getMyCourses()
  const id = `mine-${source.id}-${Date.now()}`
  const myCourse = {
    ...source,
    id,
    title: `${source.title} (bản của tôi)`,
    status: 'active',
    students: 0,
    progress: 0,
    clonedFromId: source.id,
    clonedAt: new Date().toISOString(),
  }
  setMyCourses([myCourse, ...list])
  return myCourse
}

/**
 * Xóa my course theo id.
 * @param {string} id
 */
export function removeMyCourse(id) {
  const list = getMyCourses().filter((c) => c.id !== id)
  setMyCourses(list)
}

/**
 * Lấy my course theo id.
 * @param {string} id
 */
export function getMyCourseById(id) {
  return getMyCourses().find((c) => c.id === id) || null
}

/**
 * Publish một curriculum mới từ Builder.
 *
 * BUG P0: trước đây nút "Publish curriculum" không có onClick nên mọi chỉnh
 * sửa trong Builder đều mất. Hàm này là chỗ ghi thật xuống localStorage.
 *
 * @param {object} draft - curriculum từ Builder (chưa có id)
 * @returns {object} curriculum đã lưu
 */
export function saveMyCourse(draft) {
  const list = getMyCourses()
  const myCourse = {
    ...draft,
    id: draft.id || `mine-new-${Date.now()}`,
    status: 'active',
    students: draft.students ?? 0,
    progress: draft.progress ?? 0,
    publishedAt: new Date().toISOString(),
  }
  setMyCourses([myCourse, ...list])
  return myCourse
}

/**
 * Cập nhật một my course đã có.
 * @param {string} id
 * @param {object} patch
 * @returns {object|null} curriculum sau cập nhật, null nếu không tìm thấy
 */
export function updateMyCourse(id, patch) {
  const list = getMyCourses()
  let updated = null
  const next = list.map((c) => {
    if (c.id !== id) return c
    updated = { ...c, ...patch, updatedAt: new Date().toISOString() }
    return updated
  })
  if (updated) setMyCourses(next)
  return updated
}