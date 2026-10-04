/**
 * @file Handouts domain logic — pure module, no React/axios.
 * Wrapper cho 11+ handouts từ Provider Guide Appendix A.
 * Lookup theo id, category; validate submission forms.
 */

import handoutsData from '@/../public/data/handouts.json'

const HANDOUTS = handoutsData.handouts || []

/**
 * Lấy handout theo id.
 * @param {string} id
 * @returns {object|undefined}
 */
export function getHandout(id) {
  return HANDOUTS.find((h) => h.id === id)
}

/**
 * List tất cả handouts.
 * @returns {object[]}
 */
export function listHandouts() {
  return HANDOUTS
}

/**
 * Lấy handouts theo category.
 * @param {string} category — 'cognitive' | 'behavioral' | 'relaxation' | 'monitoring' | 'problem-solving' | 'session-prep' | 'orientation' | 'relapse-prevention' | 'exposure'
 * @returns {object[]}
 */
export function getHandoutsByCategory(category) {
  return HANDOUTS.filter((h) => h.category === category)
}

/**
 * Lấy unique categories.
 * @returns {string[]}
 */
export function getCategories() {
  return [...new Set(HANDOUTS.map((h) => h.category))]
}

/**
 * Validate một submission theo handout schema.
 * Check required fields + type (number/text/textarea/select).
 * @param {object} handout
 * @param {object} formData
 * @returns {{valid: boolean, errors: string[]}}
 */
export function validateSubmission(handout, formData) {
  const errors = []
  if (!handout) {
    errors.push('Handout không tồn tại')
    return { valid: false, errors }
  }
  for (const field of handout.fields || []) {
    const value = formData?.[field.key]
    if (field.required) {
      if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
        errors.push(`Field "${field.label}" là bắt buộc`)
        continue
      }
    }
    if (value !== undefined && value !== null && value !== '') {
      if (field.type === 'number') {
        const num = Number(value)
        if (Number.isNaN(num)) {
          errors.push(`Field "${field.label}" phải là số`)
        } else if (field.min !== undefined && num < field.min) {
          errors.push(`Field "${field.label}" phải ≥ ${field.min}`)
        } else if (field.max !== undefined && num > field.max) {
          errors.push(`Field "${field.label}" phải ≤ ${field.max}`)
        }
      }
      if (field.type === 'select' && field.options && !field.options.includes(value)) {
        errors.push(`Field "${field.label}" phải là một trong: ${field.options.join(', ')}`)
      }
    }
  }
  return { valid: errors.length === 0, errors }
}

/**
 * Tính mood delta cho thought record 7-cột.
 * @param {object} formData — { emotion: 'sad (80)', rateMoodNow: 30 }
 * @returns {{beforeMood: number|null, afterMood: number|null, delta: number|null, improvement: boolean}}
 */
export function calculateThoughtRecordDelta(formData) {
  // Parse emotion string like 'sad (80)' → 80
  let beforeMood = null
  if (formData?.emotion) {
    const match = formData.emotion.match(/\((\d+)\)/)
    if (match) beforeMood = Number(match[1])
  }
  const afterMood = formData?.rateMoodNow != null ? Number(formData.rateMoodNow) : null
  const delta = beforeMood != null && afterMood != null ? beforeMood - afterMood : null
  return {
    beforeMood,
    afterMood,
    delta,
    improvement: delta != null && delta > 0,
  }
}

/**
 * Tính mood improvement score tổng quát (0-100).
 * Higher = better improvement.
 * @param {number} beforeMood 0-100
 * @param {number} afterMood 0-100
 * @returns {number} 0-100
 */
export function calculateMoodImprovement(beforeMood, afterMood) {
  if (beforeMood == null || afterMood == null) return 0
  const delta = beforeMood - afterMood // positive = improvement
  if (delta <= 0) return 0
  return Math.min(100, Math.round((delta / beforeMood) * 100))
}

/**
 * Lấy "pool" handouts mà bác sĩ có thể giao cho bệnh nhân.
 *
 * Lưu ý lâm sàng: handouts KHÔNG được gán sẵn vào curriculum/session. Mỗi
 * buổi bác sĩ chọn handout phù hợp tình trạng bệnh nhân rồi giao riêng — xem
 * `src/features/treatment/domain/homeworkPolicy.js`. Hàm này chỉ liệt kê
 * những gì CÓ SẴN để chọn, không gợi ý theo giáo trình.
 *
 * @param {string} [category] - lọc theo category nếu muốn
 * @returns {object[]}
 */
export function getHandoutPool(category) {
  return category ? getHandoutsByCategory(category) : HANDOUTS
}

/**
 * Đếm số handouts theo category.
 * @returns {Record<string, number>}
 */
export function countHandoutsByCategory() {
  const counts = {}
  for (const h of HANDOUTS) {
    counts[h.category] = (counts[h.category] || 0) + 1
  }
  return counts
}
