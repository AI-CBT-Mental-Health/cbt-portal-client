/**
 * @file Safety Plan domain logic — pure module, no React/axios.
 * Stanley-Brown Safety Plan (6 bước) theo Provider Guide p.47 + p.135.
 * - buildSafetyPlan: tạo plan từ input
 * - validateSafetyPlan: check required steps
 * - escalateToEmergency: routing logic cho crisis
 */

import crisisResources from '@/../public/data/crisis-resources.json'

/**
 * Tạo Safety Plan object từ input.
 * @param {object} input — 6 bước + reasonsToLiving optional
 * @returns {object}
 */
export function buildSafetyPlan(input) {
  return {
    id: input.id || `sp-${Date.now()}`,
    clientId: input.clientId,
    createdAt: input.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    warningSigns: input.warningSigns || [],
    internalCoping: input.internalCoping || [],
    socialDistractions: input.socialDistractions || [],
    supportContacts: input.supportContacts || [],
    professionalContacts: input.professionalContacts || [],
    lethalMeans: input.lethalMeans || [],
    reasonsToLive: input.reasonsToLive || [],
    location: input.location || '',
    emergencyContact: input.emergencyContact || '',
  }
}

/**
 * Validate safety plan — check required steps có ít nhất 1 item.
 * @param {object} plan
 * @returns {{valid: boolean, missingSteps: string[], errors: string[]}}
 */
export function validateSafetyPlan(plan) {
  const missingSteps = []
  const errors = []

  if (!plan) {
    return { valid: false, missingSteps: [], errors: ['Plan không tồn tại'] }
  }

  const stepMap = {
    warningSigns: '1. Warning Signs',
    internalCoping: '2. Internal Coping',
    socialDistractions: '3. Social Distractions',
    supportContacts: '4. Support Contacts',
    professionalContacts: '5. Professional Contacts',
    lethalMeans: '6. Lethal Means',
  }

  for (const [key, label] of Object.entries(stepMap)) {
    if (!plan[key] || !Array.isArray(plan[key]) || plan[key].length === 0) {
      missingSteps.push(label)
    }
  }

  if (!plan.emergencyContact) {
    errors.push('Cần nhập số điện thoại khẩn cấp')
  }
  if (!plan.location) {
    errors.push('Cần nhập vị trí hiện tại (cho emergency routing)')
  }

  return {
    valid: missingSteps.length === 0 && errors.length === 0,
    missingSteps,
    errors,
  }
}

/**
 * Escalation routing khi crisis detected.
 * Trả về danh sách actions cần thực hiện theo severity.
 * @param {'none'|'low'|'medium'|'high'} severity
 * @param {object} [context] — { phq9Score, hasSafetyPlan, location, language }
 * @returns {Array<{action: string, priority: number, label: string, contact?: string}>}
 */
export function escalateToEmergency(severity, context = {}) {
  const actions = []

  if (severity === 'high') {
    actions.push({
      action: 'show-hotline',
      priority: 1,
      label: 'Hiển thị đường dây nóng khẩn cấp (111, 115)',
      contact: '111',
    })
    actions.push({
      action: 'block-platform',
      priority: 2,
      label: 'Tạm khóa các tính năng chat/intake',
    })
    actions.push({
      action: 'route-emergency',
      priority: 3,
      label: 'Hướng dẫn gọi 115 cấp cứu y tế',
      contact: '115',
    })
    actions.push({
      action: 'notify-supervisor',
      priority: 4,
      label: 'Thông báo cho supervisor + admin (audit trail)',
    })
    if (!context.hasSafetyPlan) {
      actions.push({
        action: 'require-safety-plan',
        priority: 5,
        label: 'Yêu cầu tạo Safety Plan trước khi tiếp tục',
      })
    }
    if (context.location) {
      actions.push({
        action: 'route-to-nearest',
        priority: 6,
        label: `Hướng dẫn đến cơ sở y tế gần ${context.location}`,
      })
    }
  } else if (severity === 'medium') {
    actions.push({
      action: 'show-hotline',
      priority: 1,
      label: 'Hiển thị đường dây tư vấn tâm lý',
      contact: '1900 1533',
    })
    actions.push({
      action: 'priority-matching',
      priority: 2,
      label: 'Match với counselor có crisisCompetent=true và maxSeverity ≥ moderately-severe',
    })
    actions.push({
      action: 'frequent-checkins',
      priority: 3,
      label: 'Tăng tần suất check-in (3 lần/tuần thay vì 1)',
    })
    if (!context.hasSafetyPlan) {
      actions.push({
        action: 'require-safety-plan',
        priority: 4,
        label: 'Khuyến nghị tạo Safety Plan',
      })
    }
  } else if (severity === 'low') {
    actions.push({
      action: 'monitor',
      priority: 1,
      label: 'Tiếp tục theo dõi, thêm check-in sau 1 tuần',
    })
    actions.push({
      action: 'self-care',
      priority: 2,
      label: 'Khuyến nghị bài tập self-care (Mood Monitoring, Activities)',
    })
  } else {
    actions.push({
      action: 'continue-normal',
      priority: 1,
      label: 'Tiếp tục workflow bình thường',
    })
  }

  return actions.sort((a, b) => a.priority - b.priority)
}

/**
 * Lấy hotlines theo region.
 * @param {string} [region]
 * @returns {object[]}
 */
export function getHotlinesByRegion(region) {
  if (!region) return crisisResources.hotlines
  return crisisResources.hotlines.filter(
    (h) => h.region === region || h.region === 'Toàn quốc',
  )
}

/**
 * Lấy hotlines theo type.
 * @param {'crisis'|'emergency'|'psychological'|'facility'|'text'} type
 * @returns {object[]}
 */
export function getHotlinesByType(type) {
  return crisisResources.hotlines.filter((h) => h.type === type)
}

/**
 * Suggest hotlines cho crisis.
 * Ưu tiên: 115 (emergency) → 111 (crisis) → regional psychological.
 * @param {object} context
 * @returns {object[]}
 */
export function suggestHotlines(context = {}) {
  const suggested = []
  const emergency = crisisResources.hotlines.find((h) => h.id === 'hotline-115')
  const crisis = crisisResources.hotlines.find((h) => h.id === 'hotline-tong-dai-111')
  if (emergency) suggested.push(emergency)
  if (crisis) suggested.push(crisis)
  const regional = getHotlinesByRegion(context.location)
  for (const h of regional) {
    if (!suggested.find((s) => s.id === h.id)) suggested.push(h)
  }
  return suggested
}

/**
 * Tính safety plan completion rate (0-100).
 * @param {object} plan
 * @returns {number}
 */
export function calculateSafetyPlanCompletion(plan) {
  if (!plan) return 0
  const total = 6
  let filled = 0
  for (const key of ['warningSigns', 'internalCoping', 'socialDistractions', 'supportContacts', 'professionalContacts', 'lethalMeans']) {
    if (plan[key]?.length > 0) filled++
  }
  return Math.round((filled / total) * 100)
}
