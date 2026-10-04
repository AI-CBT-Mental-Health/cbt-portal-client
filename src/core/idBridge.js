/**
 * @file idBridge — ánh xạ giữa các hệ id khác nhau trong mock data.
 *
 * VÌ SAO CẦN FILE NÀY:
 * Dữ liệu mock dùng 3 hệ id song song, không thống nhất:
 *
 *   | Hệ            | Mẫu                | Nguồn                          |
 *   |---------------|--------------------|--------------------------------|
 *   | mockAuth      | t-001 / c-001      | src/data/mockAuth.js           |
 *   | counselors    | t-001              | public/data/counselors.json    |
 *   | schedule      | counselor-1        | public/data/schedule.json      |
 *   | assignments   | client-001         | public/data/quiz-assignments   |
 *   | curricula     | curriculum-dep-001 | public/data/curricula.json     |
 *   | schedule      | depression-cbt     | public/data/schedule.json      |
 *
 * Hệ quả: lọc `schedule.sessions` theo `counselorId === user.id` sẽ luôn rỗng
 * vì `t-001` khác `counselor-1`. File này gom các quy tắc chuyển đổi vào một
 * chỗ để không phải đoán mò ở từng màn hình.
 *
 * Pure module: không import React, không import axios.
 */

/** @param {string} id @returns {string} phần số sau dấu gạch cuối cùng */
function numericSuffix(id) {
  const m = String(id).match(/(\d+)\s*$/)
  // Bỏ khoảng trắng thừa và số 0 ở đầu: `t-001` và `counselor-1` phải ra cùng
  // giá trị "1", nếu không việc so khớp giữa 2 hệ id sẽ luôn fail.
  return m ? String(Number(m[1])) : ''
}

/**
 * Số thứ tự của tham vấn viên (1, 2, 3...) từ bất kỳ hệ id nào.
 * `t-001` → 1, `counselor-1` → 1.
 *
 * @param {string|undefined|null} id
 * @returns {string} chuỗi số, rỗng nếu không trích được
 */
export function counselorOrdinal(id) {
  return numericSuffix(id)
}

/**
 * Hai id cùng tham vấn viên hay không, bất kể thuộc hệ nào.
 *
 * @param {string|undefined|null} a
 * @param {string|undefined|null} b
 * @returns {boolean}
 */
export function isSameCounselor(a, b) {
  if (!a || !b) return false
  if (a === b) return true
  const oa = counselorOrdinal(a)
  const ob = counselorOrdinal(b)
  return Boolean(oa) && oa === ob
}

/**
 * Số thứ tự của bệnh nhân, tương tự counselorOrdinal.
 * `c-001` → 1, `client-001` → 1.
 *
 * @param {string|undefined|null} id
 * @returns {string}
 */
export function clientOrdinal(id) {
  return numericSuffix(id)
}

/**
 * Hai id cùng bệnh nhân hay không.
 *
 * @param {string|undefined|null} a
 * @param {string|undefined|null} b
 * @returns {boolean}
 */
export function isSameClient(a, b) {
  if (!a || !b) return false
  if (a === b) return true
  const oa = clientOrdinal(a)
  const ob = clientOrdinal(b)
  return Boolean(oa) && oa === ob
}

/**
 * Bảng ánh xạ `schedule.json.courseId` → `curricula.json.id`.
 *
 * Đây là ánh xạ tường minh, không suy diễn từ tên: schedule dùng slug ngắn
 * (`depression-cbt`) còn curricula dùng id đầy đủ (`curriculum-depression-001`).
 * Hai bộ này độc lập nên không có khoá ngoại thật giữa chúng.
 */
const COURSE_ID_TO_CURRICULUM = {
  'depression-cbt': 'curriculum-depression-001',
  'anxiety-cbt': 'curriculum-anxiety-001',
  'ptsd-cbt': 'curriculum-panic-ptsd-001',
}

/**
 * Tra curriculum tương ứng cho 1 buổi hẹn.
 *
 * @param {{ courseId?: string }} session
 * @param {{ curricula?: object[] }} curriculaData
 * @returns {object|null}
 */
export function findCurriculumForSession(session, curriculaData) {
  if (!session?.courseId) return null
  const targetId = COURSE_ID_TO_CURRICULUM[session.courseId]
  if (!targetId) return null
  return (curriculaData?.curricula || []).find((c) => c.id === targetId) || null
}

/** @param {string} courseId @returns {string|null} curriculum id tương ứng */
export function curriculumIdForCourseId(courseId) {
  return COURSE_ID_TO_CURRICULUM[courseId] || null
}
