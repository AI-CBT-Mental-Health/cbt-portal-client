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