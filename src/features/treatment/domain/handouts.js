/**
 * @file Domain knowledge về các CBT handouts.
 *
 * Trước đây file này `import handoutsData from '@/../public/data/handouts.json'`
 * và đóng gói cứng toàn bộ schema + checklist vào bundle FE — không thể cập
 * nhật mà không rebuild, và sẽ mất ngay khi xoá `public/data/handouts.json`.
 *
 * Nay danh sách handout do BE cung cấp qua `GET /exercises`
 * (`features/exercises/data/useExercises.js`). Mỗi entity `Exercise` kèm
 * `fields` (lược đồ form) và `validation` (luật validate). Hàm `getHandout`
 * và `validateSubmission` giữ nguyên chữ ký để `handoutEngine` không phải đổi
 * API, nhưng nhận thêm `exerciseService` qua DI thay vì đọc thẳng JSON.
 *
 * Vì sao làm DI: `handoutEngine.js` cần gọi `getHandout(id)` nhưng giờ đây
 * data đến từ server (cache, async). Truyền service qua tham số cho phép
 * test vẫn chạy đồng bộ với fixture, production gọi service thật.
 */

/** @typedef {{ id: string, title: string, fields: Array<object>, validation?: object, scoring?: object }} HandoutSpec */

/**
 * Service truy xuất exercise (FE gọi hook React Query, test truyền fixture).
 *
 * @typedef {{
 *   get: (id: string) => Promise<HandoutSpec|null>,
 *   list: () => Promise<HandoutSpec[]>,
 * }} HandoutService
 */

/** @type {HandoutService|null} */
let serviceInstance = null

/**
 * Gán service lấy exercise. Hook tầng trên gọi 1 lần ở App mount.
 * Test gọi với fixture; production dùng `useExercises` qua helper riêng.
 *
 * @param {HandoutService|null} service
 */
export function setHandoutService(service) {
  serviceInstance = service
}

/**
 * Lấy 1 handout theo id.
 *
 * Backward-compatible: cho phép truyền thẳng object (test fixture) thay vì id.
 *
 * @param {string|HandoutSpec} input
 * @returns {HandoutSpec|null}
 */
export function getHandout(input) {
  if (!input) return null
  if (typeof input !== 'string') return input
  if (!serviceInstance) return null
  // service trong production là async; test fixture dùng đồng bộ.
  const fromService = serviceInstance.getSync?.(input)
  if (fromService) return fromService
  return null
}

/**
 * Validate submission dựa trên lược đồ trong `handout.fields`.
 *
 * @param {HandoutSpec|null} handout
 * @param {object} formData
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateSubmission(handout, formData) {
  if (!handout) {
    return { valid: false, errors: ['Khong tim thay bai tap'] }
  }
  if (!handout.fields) {
    return { valid: true, errors: [] }
  }
  const errors = []
  for (const field of handout.fields) {
    if (field.required) {
      const key = field.id ?? field.key
      const value = formData?.[key]
      if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) {
        errors.push(`Thieu truong bat buoc: ${field.label || key}`)
      }
    }
  }
  return { valid: errors.length === 0, errors }
}

/**
 * Tính chênh lệch tâm trạng từ thời điểm đầu buổi tới sau bài tập.
 *
 * @param {object|null} formData
 * @param {number} [formData.rateMoodBefore]
 * @param {number} [formData.rateMoodNow]
 * @returns {{ before: number|null, after: number|null, delta: number|null, improvement: boolean|null } | null}
 */
export function calculateMoodImprovement(formData) {
  if (!formData) return null
  const before = formData.rateMoodBefore
  const after = formData.rateMoodNow
  if (before == null && after == null) return null
  const safeBefore = typeof before === 'number' ? before : null
  const safeAfter = typeof after === 'number' ? after : null
  if (safeBefore == null || safeAfter == null) {
    return { before: safeBefore, after: safeAfter, delta: null, improvement: null }
  }
  const delta = safeBefore - safeAfter
  return { before: safeBefore, after: safeAfter, delta, improvement: delta > 0 }
}

/**
 * So sánh nhật ký suy nghĩ với baseline để chấm điểm CBT.
 *
 * @param {object|null} formData
 * @returns {{ evidenceFor: number, evidenceAgainst: number, balanced: boolean } | null}
 */
export function calculateThoughtRecordDelta(formData) {
  if (!formData) return null
  const evFor = (formData.evidenceFor || '').split('\n').filter((l) => l.trim()).length
  const evAgainst = (formData.evidenceAgainst || '').split('\n').filter((l) => l.trim()).length
  // Cân bằng khi người dùng xét cả hai phía — chỉ số CBT cốt lõi.
  return { evidenceFor: evFor, evidenceAgainst: evAgainst, balanced: evFor > 0 && evAgainst > 0 }
}

/**
 * Lược đồ thought record 7 cột — schema mặc định dùng khi BE chưa trả về
 * schema cho id này (fallback để test và demo không phụ thuộc seed).
 *
 * Đánh dấu `required: true` cho cả 7 cột: CBT lâm sàng cần đủ 7 cột để
 * chấm evidence balance và alternative thought. Nếu thiếu cột nào thì
 * counselor không chấm được.
 */
export const THOUGHT_RECORD_SCHEMA = {
  id: 'thought-record-7col',
  title: 'Thought Record 7 cột',
  fields: [
    { id: 'situation', label: 'Tình huống', type: 'text', required: true },
    { id: 'automaticThought', label: 'Suy nghĩ tự động', type: 'textarea', required: true },
    { id: 'emotion', label: 'Cảm xúc', type: 'text', required: true },
    { id: 'evidenceFor', label: 'Bằng chứng ủng hộ', type: 'textarea', required: true },
    { id: 'evidenceAgainst', label: 'Bằng chứng phản bác', type: 'textarea', required: true },
    { id: 'alternativeThought', label: 'Suy nghĩ thay thế', type: 'textarea', required: true },
    { id: 'rateMoodBefore', label: 'Tâm trạng trước (0-100)', type: 'number', required: true },
    { id: 'rateMoodNow', label: 'Tâm trạng sau (0-100)', type: 'number', required: true },
  ],
}

/** Schema fallback cho SOLVED (Problem Solving) — dùng khi test/demo. */
export const SOLVED_SCHEMA = {
  id: 'solved-problem-solving',
  title: 'SOLVED Problem Solving',
  fields: [
    { id: 'specificProblem', label: 'Vấn đề cụ thể', type: 'text', required: true },
    { id: 'openMind', label: 'Mở lòng', type: 'textarea', required: true },
    { id: 'listSolutions', label: 'Liệt kê giải pháp', type: 'textarea', required: true },
    { id: 'prosAndCons', label: 'Ưu/nhược', type: 'textarea', required: true },
    { id: 'verify', label: 'Xác minh', type: 'textarea', required: true },
    { id: 'enact', label: 'Hành động', type: 'textarea', required: true },
    { id: 'decide', label: 'Quyết định', type: 'text', required: true },
  ],
}

/** Schema fallback cho Rating Moods (Activity Diary) — dùng khi test/demo. */
export const RATING_MOODS_SCHEMA = {
  id: 'rating-moods',
  title: 'Nhật ký hoạt động & tâm trạng',
  fields: [
    { id: 'event1', label: 'Hoạt động 1', type: 'text', required: true },
    { id: 'mood1', label: 'Tâm trạng 1 (0-100)', type: 'number', required: true },
    { id: 'event2', label: 'Hoạt động 2', type: 'text' },
    { id: 'mood2', label: 'Tâm trạng 2 (0-100)', type: 'number' },
    { id: 'event3', label: 'Hoạt động 3', type: 'text' },
    { id: 'mood3', label: 'Tâm trạng 3 (0-100)', type: 'number' },
    { id: 'event4', label: 'Hoạt động 4', type: 'text' },
    { id: 'mood4', label: 'Tâm trạng 4 (0-100)', type: 'number' },
  ],
}

/**
 * Service mặc định (synchronous fixture) dùng cho test và môi trường
 * dev khi BE chưa seed. Production cần `setHandoutService(...)` với
 * service thật từ `useExercises` cache.
 */
export const FIXTURE_SERVICE = {
  /** @type {Record<string, HandoutSpec>} */
  _store: {
    'thought-record-7col': THOUGHT_RECORD_SCHEMA,
    'solved-problem-solving': SOLVED_SCHEMA,
    'rating-moods': RATING_MOODS_SCHEMA,
  },
  /** @param {string} id */
  getSync(id) {
    return this._store[id] ?? null
  },
  async get(id) {
    return this.getSync(id)
  },
  async list() {
    return Object.values(this._store)
  },
}

// Auto-wire service mặc định. Production thay bằng service thật qua setHandoutService.
if (!serviceInstance) {
  setHandoutService(FIXTURE_SERVICE)
}
