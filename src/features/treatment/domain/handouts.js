/**
 * @file Domain knowledge về các CBT handouts.
 *
 * Truoc day file nay `import handoutsData from '@/../public/data/handouts.json'`
 * va dong goi cung toan bo schema + checklist vao bundle FE — khong the cap
 * nhat ma khong rebuild, va se mat ngay khi xoa `public/data/handouts.json`.
 *
 * Theo yeu cau "bai tap phai do bac si tao, khong duoc hardcode", catalog
 * schema cua moi dang form (CBT worksheets) do counselor/admin tao va luu
 * tren server (`HandoutDefinition` table, route GET `/api/v1/handouts`).
 * Client load qua hook `useHandouts()` o `features/handouts/data/useHandouts.js`.
 *
 * Module nay chi giu:
 *  - DI cho handout engine (`setHandoutService`, `getHandoutService`).
 *  - Helper `createHandoutServiceFromList(list)` wrap array tu React Query
 *    thanh service async (co `getSync` + `get` + `list`).
 *  - Validation + scoring helpers (pure logic, khong phu thuoc schema).
 *
 * Cac helper scoring/validation phia duoi van giu vi:
 *  - Chung la pure logic (validate required fields, tinh mood improvement,
 *    thought record delta) — thay doi khi catalog schema nhat.
 *  - Caller (`handoutEngine.js`) su dung thong qua `getHandout(id)` de lay
 *    schema, roi goi `validateSubmission(handout, formData)` va
 *    `calculateMoodImprovement(formData)`...
 */

/** @typedef {{ id: string, label: string, type: string, required?: boolean, options?: string[] }} HandoutField */
/** @typedef {{ id: string, title: string, fields?: HandoutField[], category?: string, scope?: 'global' | 'personal', createdById?: string|null, version?: number }} HandoutSpec */

/**
 * Service truy xuat handout (FE goi hook React Query, test truyền fixture).
 *
 * @typedef {{
 *   getSync: (id: string) => HandoutSpec|null,
 *   get: (id: string) => Promise<HandoutSpec|null>,
 *   list: () => Promise<HandoutSpec[]>,
 * }} HandoutService
 */

/** @type {HandoutService|null} */
let serviceInstance = null

/**
 * Gan service lay handout. App-level goi 1 lan sau khi `useHandouts()` tra ve
 * data. Test goi voi fixture; production goi voi
 * `createHandoutServiceFromList(handouts)`.
 *
 * @param {HandoutService|null} service
 */
export function setHandoutService(service) {
  serviceInstance = service
}

/**
 * @returns {HandoutService|null}
 */
export function getHandoutService() {
  return serviceInstance
}

/**
 * Wrap mot array handout (dang FE doc tu `GET /handouts`) thanh
 * `HandoutService` de truyen vao `setHandoutService`.
 *
 * @param {HandoutSpec[]} list — mang handout tu BE
 * @returns {HandoutService}
 */
export function createHandoutServiceFromList(list) {
  const store = new Map()
  for (const h of list || []) {
    if (h && h.id) store.set(h.id, h)
  }
  return {
    getSync(id) {
      return store.get(id) ?? null
    },
    async get(id) {
      return store.get(id) ?? null
    },
    async list() {
      return Array.from(store.values())
    },
  }
}

/**
 * Lay 1 handout theo id.
 *
 * Backward-compatible: cho phep truyen thang object (test fixture) thay vi id.
 *
 * @param {string|HandoutSpec} input
 * @returns {HandoutSpec|null}
 */
export function getHandout(input) {
  if (!input) return null
  if (typeof input !== 'string') return input
  if (!serviceInstance) return null
  // service trong production la async; test fixture dung dong bo.
  const fromService = serviceInstance.getSync?.(input)
  if (fromService) return fromService
  return null
}

/**
 * Validate submission dua tren luoc do trong `handout.fields`.
 *
 * @param {HandoutSpec|null} handout
 * @param {object} formData
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateSubmission(handout, formData) {
  if (!handout) {
    return { valid: false, errors: ['Không tìm thấy bài tập'] }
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
        errors.push(`Thiếu trường bắt buộc: ${field.label || key}`)
      }
    }
  }
  return { valid: errors.length === 0, errors }
}

/**
 * Tinh chenh lech tam trang tu thoi diem dau buoi toi sau bai tap.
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
 * So sanh nhat ky suy nghi voi baseline de cham diem CBT.
 *
 * @param {object|null} formData
 * @returns {{ evidenceFor: number, evidenceAgainst: number, balanced: boolean } | null}
 */
export function calculateThoughtRecordDelta(formData) {
  if (!formData) return null
  const evFor = (formData.evidenceFor || '').split('\n').filter((l) => l.trim()).length
  const evAgainst = (formData.evidenceAgainst || '').split('\n').filter((l) => l.trim()).length
  // Can bang khi nguoi dung xet ca hai phia — chi so CBT cot loi.
  return { evidenceFor: evFor, evidenceAgainst: evAgainst, balanced: evFor > 0 && evAgainst > 0 }
}
