/**
 * @file Safety Plan domain logic — pure module, no React/axios.
 * Stanley-Brown Safety Plan (6 bước) theo Provider Guide p.47 + p.135.
 *
 * - buildSafetyPlan: tạo plan từ input
 * - validateSafetyPlan: check required steps
 * - escalateToEmergency: routing logic cho crisis
 *
 * Lưu ý: validate + completion **cũng** chạy lại ở BE (`POST /crisis/safety-plan`
 * gọi chính `validateSafetyPlan` phía server). Giữ bản ở đây vì nó chạy tức
 * thời khi người dùng bấm "Lưu" — chặn ở client tiết kiệm 1 round-trip trên
 * đúng đường dẫn khẩn cấp. Bản server là bản quyết định.
 *
 * Danh sách hotline **không** nằm ở đây nữa: trước đây import thẳng
 * `public/data/crisis-resources.json` khiến số điện thoại cứu người bị đóng
 * băng vào bundle FE — không sửa được sau khi build, không có audit, và mất
 * ngay khi BE đổi số. Nay đọc từ `GET /crisis/hotlines` (xem
 * `features/crisis/data/useCrisisResources.js`).
 */

/**
 * Tạo Safety Plan object từ input.
 * @param {object} input — 6 bước + reasonsToLive optional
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

/** 6 bước bắt buộc của Stanley-Brown, dùng cho cả validate lẫn completion. */
export const SAFETY_PLAN_STEPS = [
  { key: 'warningSigns', label: '1. Warning Signs' },
  { key: 'internalCoping', label: '2. Internal Coping' },
  { key: 'socialDistractions', label: '3. Social Distractions' },
  { key: 'supportContacts', label: '4. Support Contacts' },
  { key: 'professionalContacts', label: '5. Professional Contacts' },
  { key: 'lethalMeans', label: '6. Lethal Means' },
]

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

  for (const { key, label } of SAFETY_PLAN_STEPS) {
    if (!Array.isArray(plan[key]) || plan[key].length === 0) {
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
 * Chuẩn hoá hotline từ `GET /crisis/hotlines` về shape UI dùng.
 *
 * BE map entity `CrisisResource` → `Hotline` (bỏ `availability` thành boolean
 * `available24h`, không có `address`). Giữ 1 hàm chuyển đổi để UI không phải
 * nhớ 2 shape khác nhau, và để sau này BE đổi envelope chỉ sửa 1 chỗ.
 *
 * @param {object} h
 * @returns {object}
 */
export function toHotlineCard(h) {
  if (!h) return h
  return {
    ...h,
    availability: h.available24h ? '24/7' : h.availability || 'Theo giờ',
    address: h.address || '',
  }
}

/**
 * Sắp xếp ưu tiên đường dây cứu người.
 *
 * Màn hình khủng hoảng chỉ hiện 6 thẻ đầu, nên thứ tự phải bảo đảm 115 (cấp
 * cứu) và 111 (khủng hoảng) luôn nằm trong đó. Trước đây lấy `slice(0, 6)` theo
 * thứ tự DB trả về — không có gì đảm bảo điều đó.
 *
 * @param {{id?: string, type?: string}} h
 * @returns {number} số nhỏ = hiện sớm hơn
 */
export function hotlinePriority(h) {
  const id = String(h?.id || '').toLowerCase()
  const phone = String(h?.phone || '').replace(/\D/g, '')
  if (id.includes('115') || phone === '115' || h?.type === 'emergency') return 0
  if (id.includes('111') || phone === '111') return 1
  if (h?.type === 'crisis') return 2
  if (h?.type === 'text') return 4
  return 3
}

/** Số hotline hiện tối đa trên màn hình khủng hoảng. */
export const MAX_HOTLINES = 6

/**
 * Xếp hotline theo mức ưu tiên (115, 111 trước) và cắt còn `MAX_HOTLINES`.
 * Không đổi mảng đầu vào.
 *
 * @param {object[] | undefined} hotlines
 * @returns {object[]}
 */
export function sortHotlines(hotlines) {
  return [...(hotlines || [])]
    .sort((a, b) => hotlinePriority(a) - hotlinePriority(b))
    .slice(0, MAX_HOTLINES)
}

/**
 * Chuẩn hoá số điện thoại cho `href="tel:"`: bỏ khoảng trắng, dấu chấm, gạch
 * nối; giữ dấu `+` đầu số. Trả chuỗi rỗng khi không có chữ số nào, để caller
 * không render link gọi vào số rác.
 *
 * @param {string | null | undefined} phone
 * @returns {string}
 */
export function toTelHref(phone) {
  const raw = String(phone ?? '').trim()
  const digits = raw.replace(/\D/g, '')
  if (!digits) return ''
  return `tel:${raw.startsWith('+') ? '+' : ''}${digits}`
}

/**
 * Lấy hotlines theo region từ danh sách đã tải.
 *
 * Khớp cả có dấu lẫn không dấu vì người dùng gõ tay ("Ha Noi") trong khi DB
 * lưu tiếng Việt có dấu ("Hà Nội"). BE đã xử lý việc này ở `?region=`; hàm
 * này là fallback phía client cho khi đã có sẵn cả danh sách.
 *
 * @param {object[]} hotlines
 * @param {string} [region]
 * @returns {object[]}
 */
export function getHotlinesByRegion(hotlines, region) {
  const list = hotlines || []
  if (!region) return list
  const fold = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim()
  const target = fold(region)
  return list.filter((h) => {
    const hr = fold(h.region)
    return hr === target || hr === 'toan quoc' || !hr
  })
}

/**
 * Lấy hotlines theo type.
 * @param {object[]} hotlines
 * @param {'crisis'|'emergency'|'psychological'|'facility'|'text'} type
 * @returns {object[]}
 */
export function getHotlinesByType(hotlines, type) {
  return (hotlines || []).filter((h) => h.type === type)
}

/**
 * Gợi ý hotline cho một ca crisis.
 *
 * Ưu tiên theo mức khẩn cấp thật, không phụ thuộc id cụ thể (`hotline-115`):
 * 115 cấp cứu → 111 khủng hoảng → tư vấn tâm lý → theo vùng. Sắp xếp theo
 * `hotlinePriority` để id đổi trong DB không làm hỏng thứ tự cứu người.
 *
 * @param {object[]} hotlines - danh sách từ `useCrisisResources()`
 * @param {object} [context] — { location }
 * @returns {object[]}
 */
export function suggestHotlines(hotlines, context = {}) {
  const list = hotlines || []
  return getHotlinesByRegion(list, context.location)
    .slice()
    .sort((a, b) => hotlinePriority(a) - hotlinePriority(b))
    .slice(0, 3)
}

/**
 * Tính safety plan completion rate (0-100).
 * @param {object} plan
 * @returns {number}
 */
export function calculateSafetyPlanCompletion(plan) {
  if (!plan) return 0
  const total = SAFETY_PLAN_STEPS.length
  let filled = 0
  for (const { key } of SAFETY_PLAN_STEPS) {
    if (plan[key]?.length > 0) filled++
  }
  return Math.round((filled / total) * 100)
}
