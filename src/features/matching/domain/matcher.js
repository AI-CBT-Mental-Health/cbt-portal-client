/**
 * @file Counselor matching — port từ public/js/ai/counselorMatcher.js.
 * Weighted ranking: specialty (25%) + population suitability (25%) +
 * crisis competence (10%) + availability (15%) + rating (15%) + price (5%) + courses (5%).
 *
 * Update Phase 0.3 (Brief CBT Clinical Integration): thêm populationSuitability,
 * crisisCompetent, maxSeverity checks theo Provider Guide p.11.
 */

import { SEVERITY, SEVERITY_RANK, normalizeSeverity } from '@/shared/constants/severity'

/**
 * @param {Array} counselors
 * @param {{specialtyNeeded?: string[], severity?: string, crisis?: boolean, populations?: string[], preferredFormat?: string}} clientNeeds
 * @param {number} [limit=5]
 */
export function rankCounselors(counselors, clientNeeds, limit = 5) {
  const needed = (clientNeeds.specialtyNeeded || []).map((s) => s.toLowerCase())
  const severityRank =
    SEVERITY_RANK[normalizeSeverity(clientNeeds.severity)] ?? SEVERITY_RANK.unknown
  const crisis = clientNeeds.crisis || false
  const populations = clientNeeds.populations || []
  const preferredFormat = clientNeeds.preferredFormat || null

  const scored = counselors
    .filter((c) => passesHardFilters(c, { severityRank, crisis }))
    .map((c) => {
      const breakdown = {
        specialty: scoreSpecialty(c, needed, crisis, severityRank),
        population: scorePopulation(c, populations),
        crisis: scoreCrisis(c, crisis, severityRank),
        availability: c.nextAvailable ? 1 : 0,
        rating: (c.rating || 0) / 5,
        price: scorePrice(c.pricePerSession || 0),
        courseCount: Math.min((c.courseCount || 0) / 5, 1),
        format: scoreFormat(c, preferredFormat),
      }
      const matchScore =
        breakdown.specialty * 0.25 +
        breakdown.population * 0.25 +
        breakdown.crisis * 0.1 +
        breakdown.availability * 0.15 +
        breakdown.rating * 0.15 +
        breakdown.price * 0.05 +
        breakdown.courseCount * 0.05
      return {
        ...c,
        matchScore: Math.round(matchScore * 100),
        breakdown,
        reasons: buildReasons(c, breakdown, needed, populations, crisis, severityRank),
      }
    })

  scored.sort((a, b) => b.matchScore - a.matchScore)
  return scored.slice(0, limit)
}

/**
 * Hard filters: counselors must meet these to be considered.
 */
function passesHardFilters(counselor, { severityRank, crisis }) {
  // Crisis flag OR severity từ vừa-nặng trở lên → must be crisis competent.
  const highSeverity = severityRank <= SEVERITY_RANK[SEVERITY.MODERATELY_SEVERE]
  if ((crisis || highSeverity) && !counselor.crisisCompetent) {
    return false
  }
  // maxSeverity check
  if (severityRank <= SEVERITY_RANK[SEVERITY.MODERATE] && counselor.maxSeverity === 'mild') {
    return false
  }
  return true
}

function scoreSpecialty(counselor, needed, crisis, severityRank) {
  if (!needed.length && !crisis) return 0.6
  if (crisis && counselor.specialty.some((s) => /trầm cảm|khủng hoảng/i.test(s))) return 1
  const overlap = counselor.specialty.filter((s) =>
    needed.some((n) => s.toLowerCase().includes(n) || n.includes(s.toLowerCase())),
  ).length
  if (overlap >= 2) return 1
  if (overlap === 1) return 0.7
  return 0.2
}

function scorePopulation(counselor, populations) {
  if (!populations?.length) return 0.6
  if (!counselor.populationSuitability?.length) return 0.4
  const overlap = populations.filter((p) => counselor.populationSuitability.includes(p)).length
  if (overlap >= 2) return 1
  if (overlap === 1) return 0.8
  return 0.3
}

function scoreCrisis(counselor, crisis, severityRank) {
  const highSeverity = severityRank <= SEVERITY_RANK[SEVERITY.MODERATELY_SEVERE]
  if (counselor.crisisCompetent) {
    if (crisis || highSeverity) return 1
    return 0.7
  }
  return 0.3
}

function scoreFormat(counselor, preferredFormat) {
  if (!preferredFormat) return 0.5
  if (!counselor.sessionFormats?.length) return 0.5
  if (counselor.sessionFormats.includes(preferredFormat)) return 1
  return 0.3
}

function scorePrice(price) {
  if (price <= 0) return 0
  if (price <= 500000) return 1
  if (price <= 800000) return 0.85
  if (price <= 1100000) return 0.7
  return 0.5
}

/**
 * Build human-readable reasons for match.
 */
function buildReasons(counselor, breakdown, needed, populations, crisis, severityRank) {
  const reasons = []

  // Specialty reasons
  const overlap = counselor.specialty.filter((s) =>
    needed.some((n) => s.toLowerCase().includes(n) || n.includes(s.toLowerCase())),
  )
  if (overlap.length > 0) {
    reasons.push(`Chuyên môn khớp: ${overlap.join(', ')}`)
  } else if (!needed.length) {
    reasons.push('Đa chuyên môn')
  }

  // Population reasons
  if (populations.length > 0 && breakdown.population >= 0.8) {
    const popOverlap = populations.filter((p) => counselor.populationSuitability?.includes(p))
    if (popOverlap.length > 0) {
      const labels = popOverlap.map(
        (p) =>
          ({
            adolescents: 'thanh thiếu niên',
            adults: 'người trưởng thành',
            older_adults: 'người cao tuổi',
            veterans: 'cựu chiến binh',
            perinatal: 'phụ nữ sau sinh',
            telehealth_ok: 'tư vấn từ xa',
            comorbidity_ok: 'đồng bệnh',
            axis_ii_ok: 'rối loạn nhân cách',
          })[p] || p,
      )
      reasons.push(`Kinh nghiệm với: ${labels.join(', ')}`)
    }
  }

  // Crisis reasons
  if (
    counselor.crisisCompetent &&
    (crisis || severityRank <= SEVERITY_RANK[SEVERITY.MODERATELY_SEVERE])
  ) {
    reasons.push('Có năng lực xử lý khủng hoảng')
  }

  // Modality
  if (counselor.treatmentModalities?.length > 0) {
    const mods = counselor.treatmentModalities.slice(0, 3).join(', ')
    reasons.push(`Phương pháp: ${mods}`)
  }

  // Experience
  if (counselor.experience >= 10) {
    reasons.push(`${counselor.experience}+ năm kinh nghiệm`)
  }

  return reasons
}

/**
 * @param {string} severity
 * @param {string} [intakeText]
 * @returns {string[]}
 */
export function suggestSpecialty(severity, intakeText) {
  const rank = SEVERITY_RANK[normalizeSeverity(severity)] ?? SEVERITY_RANK.unknown
  const s = []
  if (rank <= SEVERITY_RANK[SEVERITY.SEVERE]) s.push('Trầm cảm', 'Khủng hoảng tâm lý')
  else if (rank <= SEVERITY_RANK[SEVERITY.MODERATE]) s.push('Trầm cảm', 'Lo âu')
  else if (rank <= SEVERITY_RANK[SEVERITY.MILD]) s.push('Lo âu', 'Căng thẳng')
  else s.push('Hỗ trợ đồng đẳng', 'Tự chăm sóc')

  if (intakeText) {
    const t = intakeText.toLowerCase()
    if (/mất ngủ|insomnia/.test(t)) s.push('Mất ngủ')
    if (/mẹ|sau sinh|baby|trẻ sơ sinh/.test(t)) s.push('Trầm cảm sau sinh')
    if (/học|sinh viên|teen|thi/.test(t)) s.push('Trầm cảm tuổi teen')
    if (/gia đình|vợ|chồng|ly hôn/.test(t)) s.push('Xung đột gia đình')
    if (/công việc|burnout|stress/.test(t)) s.push('Burnout', 'Căng thẳng nghề nghiệp')
    if (/hoảng sợ|panic|sợ/.test(t)) s.push('Hoảng sợ')
    if (/sang chấn|ptsd|tai nạn/.test(t)) s.push('PTSD')
  }
  return [...new Set(s)]
}

/**
 * Suggest populations dựa trên mức độ + intake text.
 */
export function suggestPopulations(intakeText, ageGroup) {
  const pops = []
  if (
    ageGroup === 'adolescent' ||
    /teen|sinh viên|học sinh/.test(intakeText?.toLowerCase() || '')
  ) {
    pops.push('adolescents')
  }
  if (ageGroup === 'older' || /lớn tuổi|nghỉ hưu/.test(intakeText?.toLowerCase() || '')) {
    pops.push('older_adults')
  }
  if (/sau sinh|mẹ/.test(intakeText?.toLowerCase() || '')) {
    pops.push('perinatal')
  }
  if (/cựu chiến binh|quân đội/.test(intakeText?.toLowerCase() || '')) {
    pops.push('veterans')
  }
  if (!pops.length) pops.push('adults', 'telehealth_ok')
  return [...new Set(pops)]
}
