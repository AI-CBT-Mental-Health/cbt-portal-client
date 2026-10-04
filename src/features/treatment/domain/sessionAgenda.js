/**
 * @file Session agenda domain logic — pure module, no React/axios.
 * Tích hợp Module 9 (Agenda Setting) + Module 10 (Bridging) từ Provider Guide.
 * - defaultAgenda: 50-min template theo PDF
 * - validateAgenda: check tổng minutes ≤ duration
 * - mergeAgenda: kết hợp default + custom items
 */

const DEFAULT_50MIN_TEMPLATE = [
  { item: 'Chào hỏi + kiểm tra tâm trạng', minutes: 5 },
  { item: 'Bridging Sessions (5 câu hỏi)', minutes: 10 },
  { item: 'Review homework buổi trước', minutes: 10 },
  { item: 'Agenda hôm nay (collaborative)', minutes: 5 },
  { item: 'Nội dung trị liệu chính', minutes: 15 },
  { item: 'Tóm tắt + đặt homework tuần này', minutes: 5 },
]

/**
 * Tạo agenda mặc định theo duration (phút).
 * @param {number} durationMin - 45, 50, 60 phút
 * @returns {Array<{item: string, minutes: number}>}
 */
export function defaultAgenda(durationMin = 50) {
  if (durationMin <= 30) {
    return [
      { item: 'Check-in', minutes: 5 },
      { item: 'Nội dung chính', minutes: 20 },
      { item: 'Homework', minutes: 5 },
    ]
  }
  if (durationMin <= 45) {
    return [
      { item: 'Chào hỏi + tâm trạng', minutes: 5 },
      { item: 'Bridging + homework review', minutes: 10 },
      { item: 'Nội dung chính', minutes: 25 },
      { item: 'Tóm tắt + homework', minutes: 5 },
    ]
  }
  // 50-60 min default
  return DEFAULT_50MIN_TEMPLATE.map((a) => ({ ...a }))
}

/**
 * Validate agenda: tổng minutes ≤ duration và mỗi item phải có label.
 * @param {Array<{item: string, minutes: number}>} agenda
 * @param {number} durationMin
 * @returns {{valid: boolean, totalMinutes: number, errors: string[]}}
 */
export function validateAgenda(agenda, durationMin) {
  const errors = []
  const totalMinutes = (agenda || []).reduce((sum, a) => sum + (Number(a.minutes) || 0), 0)

  if (!Array.isArray(agenda) || agenda.length === 0) {
    errors.push('Agenda không được rỗng')
  }
  if (totalMinutes > durationMin) {
    errors.push(`Tổng agenda (${totalMinutes} phút) vượt quá duration (${durationMin} phút)`)
  }
  if (totalMinutes < durationMin - 10) {
    errors.push(`Tổng agenda (${totalMinutes} phút) quá ít so với duration (${durationMin} phút). Có thể thêm nội dung.`)
  }
  for (const a of agenda || []) {
    if (!a.item || !a.item.trim()) {
      errors.push('Mỗi agenda item phải có tên')
    }
    if (!Number.isFinite(a.minutes) || a.minutes <= 0) {
      errors.push(`Item "${a.item}" phải có minutes > 0`)
    }
  }

  return {
    valid: errors.length === 0,
    totalMinutes,
    errors,
  }
}

/**
 * Merge default template với custom items. Custom items replace defaults ở cùng position.
 * @param {Array} defaultItems
 * @param {Array} customItems
 * @returns {Array}
 */
export function mergeAgenda(defaultItems, customItems) {
  if (!customItems?.length) return defaultItems
  return customItems.map((c) => ({ ...c }))
}

/**
 * Tính tổng minutes của agenda.
 * @param {Array} agenda
 * @returns {number}
 */
export function sumAgendaMinutes(agenda) {
  return (agenda || []).reduce((sum, a) => sum + (Number(a.minutes) || 0), 0)
}

/**
 * Format agenda thành chuỗi hiển thị.
 * @param {Array} agenda
 * @returns {string}
 */
export function formatAgenda(agenda) {
  return (agenda || [])
    .map((a) => `• ${a.item} (${a.minutes} phút)`)
    .join('\n')
}
