/**
 * @file Mock "My Courses" — localStorage-backed list of curricula cloned by therapist.
 *
 * Pattern: similar to mockAuth.js. Khi có BE thật, thay nội dung 4 hàm bên dưới
 * bằng axios call tới /therapist/my-courses/*; phần UI không cần đổi.
 */

import { cloneUploads } from '@/core/storage/cloneUploads'
import { stripCurriculumHomework } from '@/features/treatment/domain/homeworkPolicy'

const STORAGE_KEY = 'cbt-my-courses'

/** Đọc list đã migrate bỏ `homework` (dữ liệu cũ từ trước 2026-10 còn field này). */
function readAndMigrate() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const list = JSON.parse(raw)
    const migrated = list.map(stripCurriculumHomework)
    // Ghi lại nếu có thay đổi để dọn sạch localStorage.
    if (JSON.stringify(migrated) !== JSON.stringify(list)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated))
    }
    return migrated
  } catch {
    return []
  }
}

/** Lấy toàn bộ "my courses" của user hiện tại (mock: global). */
export function getMyCourses() {
  return readAndMigrate()
}

/** Lưu danh sách vào localStorage. */
function setMyCourses(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

/**
 * Clone một curriculum (từ Library) thành "my course".
 *
 * Tài liệu đính kèm cũng được nhân bản: tài liệu mẫu do admin tải lên nằm ở
 * `scope='template'`, `scopeId=<curriculumId>`. Nếu chỉ sao metadata thì xoá 1
 * tài liệu trong khoá của mình sẽ xoá luôn bản gốc. Hàm này gọi
 * `cloneUploads` để tạo 2 bản độc lập.
 *
 * @param {object} source - curriculum object từ Library
 * @returns {{ course: object, fileClone: Promise<{cloned: number, failed: number}> }}
 *          `fileClone` resolve sau (IndexedDB bất đồng bộ) — UI chỉ cần
 *          `void` nó, không cần await để hiển thị curriculum.
 */
export function cloneCurriculum(source) {
  const list = getMyCourses()
  const id = `mine-${source.id}-${Date.now()}`
  // Bỏ `homework` (nếu template cũ còn) — xem features/treatment/domain/homeworkPolicy.js
  const myCourse = stripCurriculumHomework({
    ...source,
    id,
    title: `${source.title} (bản của tôi)`,
    status: 'active',
    students: 0,
    progress: 0,
    clonedFromId: source.id,
    clonedAt: new Date().toISOString(),
  })
  setMyCourses([myCourse, ...list])
  // Tài liệu mẫu (`template/<sourceId>`) → tài liệu của khoá clone (`course/<id>`).
  const fileClone = cloneUploads('template', source.id, 'course', id)
  return { course: myCourse, fileClone }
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