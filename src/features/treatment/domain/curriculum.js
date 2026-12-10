/**
 * @file Curriculum domain logic — pure module, no React/axios.
 * Tích hợp Appendix B từ Provider Guide (VA MIRECC 2021).
 * - validateCurriculumForClient: population suitability + max severity check
 * - recommendCurricula: match curricula với client profile
 * - extractSessionObjectives: lấy objectives theo session number
 * - nextSessionAfter: tìm buổi kế tiếp dựa trên buổi đã hoàn thành
 *
 * Lưu ý lâm sàng: curriculum KHÔNG chứa bài tập soạn sẵn — xem
 * `src/features/treatment/domain/homeworkPolicy.js`.
 */

/**
 * Mức độ của client từ hồ sơ đánh giá 5P (`severity`), chuẩn hoá về dạng gạch
 * ngang để so khớp với phạm vi của curriculum.
 *
 * Không còn suy ra từ điểm bảng hỏi: luồng đánh giá là narrative, server sinh
 * `severity` trong bản nháp 5P.
 *
 * @param {object} client
 * @returns {string}
 */
function clientSeverityOf(client) {
  const raw = client?.severity
  if (!raw) return 'mild'
  return String(raw).trim().toLowerCase().replace(/_/g, '-')
}

/**
 * Severity ordering cho comparison.
 *
 * Khoá dùng GẠCH NGANG (`moderately-severe`) vì đó là dạng chuẩn hyphen mà
 * backend (`normalizeSeverity()` trong `shared/constants/severity.js`) trả về.
 * `normalizeSeverityRank()` bên dưới nhận cả gạch ngang lẫn gạch dưới nên
 * không còn phụ thuộc vào việc dữ liệu viết dấu gì.
 */
const SEVERITY_RANK = {
  minimal: 0,
  none: 0,
  mild: 1,
  moderate: 2,
  'moderately-severe': 3,
  severe: 4,
}

/**
 * Rank của một chuỗi mức độ, chấp nhận cả `moderately_severe` (gạch dưới) và
 * `moderately-severe` (gạch ngang) — hai format đang song song trong codebase.
 *
 * Trả `null` khi không nhận ra (không đoán) để caller tự quyết định fallback.
 *
 * @param {string|null|undefined} value
 * @returns {number|null}
 */
function normalizeSeverityRank(value) {
  if (value == null) return null
  const key = String(value).trim().toLowerCase().replace(/_/g, '-')
  if (key in SEVERITY_RANK) return SEVERITY_RANK[key]
  // Đồng nghĩa: BE map `none`/`minimum` -> `minimal`; giữ tương đương ở đây.
  if (key === 'minimum' || key === 'khong-co') return 0
  return null
}

/**
 * Check if client's severity nằm trong curriculum's range [minSeverity, maxSeverity].
 * @param {string} clientSeverity
 * @param {string} minSev
 * @param {string} maxSev
 * @returns {boolean}
 */
export function severityInRange(clientSeverity, minSev, maxSev) {
  const c = normalizeSeverityRank(clientSeverity) ?? 1
  const min = normalizeSeverityRank(minSev) ?? 0
  const max = normalizeSeverityRank(maxSev) ?? 4
  return c >= min && c <= max
}

/**
 * Check if client population tags overlap với curriculum's population suitability.
 * @param {string[]} clientPopulations
 * @param {string[]} curriculumPops
 * @returns {boolean}
 */
export function populationMatches(clientPopulations, curriculumPops) {
  if (!clientPopulations?.length) return true // no constraint
  const pops = curriculumPops ?? []
  return clientPopulations.some((p) => pops.includes(p))
}

/**
 * Validate a curriculum cho một client cụ thể.
 * Returns { valid, reasons[] } — reasons là mảng giải thích nếu invalid.
 *
 * @param {object} curriculum
 * @param {object} client — { severity, populations: [], hasCrisis: boolean, hasSubstanceAbuse: boolean, hasAxisII: boolean }
 * @returns {{valid: boolean, reasons: string[], warnings: string[]}}
 */
export function validateCurriculumForClient(curriculum, client) {
  const reasons = []
  const warnings = []

  // 1. Crisis check — nếu Q9 ≥ 1 thì curriculum bình thường không phù hợp
  if (client?.hasCrisis) {
    reasons.push('Client đang trong tình trạng khủng hoản. Cần giao thoa kế hoạch an toàn trước.')
  }

  // 2. Severity range check
  const clientSeverity = clientSeverityOf(client)

  if (!severityInRange(clientSeverity, curriculum.minSeverity, curriculum.maxSeverity)) {
    reasons.push(
      `Mức độ nghiêm trọng của client (${clientSeverity}) nằm ngoài phạm vi curriculum (${curriculum.minSeverity}–${curriculum.maxSeverity}).`,
    )
  }

  // 3. Population suitability
  if (
    client?.populations?.length &&
    !populationMatches(client.populations, curriculum.populationSuitability)
  ) {
    reasons.push('Client không thuộc nhóm đối tượng phù hợp của curriculum.')
  }

  // 4. Comorbidity warning
  if (client?.hasSubstanceAbuse) {
    warnings.push('Client có vấn đề sử dụng chất kích thích. Cân nhắc curriculum chuyên biệt.')
  }

  if (client?.hasAxisII) {
    warnings.push(
      'Client có dấu hiệu rối loạn nhân cách (Axis II). Brief CBT có thể cần điều chỉnh.',
    )
  }

  return { valid: reasons.length === 0, reasons, warnings }
}

/**
 * Score một curriculum cho client. Trả về 0-100.
 * Higher = better match.
 */
export function scoreCurriculumForClient(curriculum, client) {
  const clientSeverity = clientSeverityOf(client)

  let score = 0

  // Severity fit (40 điểm)
  if (severityInRange(clientSeverity, curriculum.minSeverity, curriculum.maxSeverity)) {
    score += 40
  } else {
    // Partial credit nếu gần range
    const clientRank = normalizeSeverityRank(clientSeverity) ?? 1
    const minRank = normalizeSeverityRank(curriculum.minSeverity) ?? 0
    const maxRank = normalizeSeverityRank(curriculum.maxSeverity) ?? 4
    if (clientRank < minRank) score += 15
    else if (clientRank > maxRank) score += 10
  }

  // Specialty overlap (30 điểm)
  const clientSpecialties = (client?.specialtyNeeded || []).map((s) => s.toLowerCase())
  const overlap = (curriculum.targetSpecialty || []).filter((s) =>
    clientSpecialties.some((cs) => s.toLowerCase().includes(cs) || cs.includes(s.toLowerCase())),
  ).length
  if (overlap >= 2) score += 30
  else if (overlap === 1) score += 20
  else if (!clientSpecialties.length) score += 15
  else score += 5

  // Population fit (20 điểm)
  if (populationMatches(client?.populations, curriculum.populationSuitability)) {
    score += 20
  }

  // Format fit (10 điểm)
  if (client?.preferredFormat && curriculum.format === client.preferredFormat) {
    score += 10
  } else if (!client?.preferredFormat) {
    score += 5
  }

  return Math.min(100, Math.round(score))
}

/**
 * Recommend top N curricula cho client, sorted by match score.
 * @param {object[]} curricula
 * @param {object} client
 * @param {number} [limit=3]
 * @returns {Array<{curriculum: object, score: number, validation: object}>}
 */
export function recommendCurricula(curricula, client, limit = 3) {
  return curricula
    .map((c) => {
      const score = scoreCurriculumForClient(c, client)
      const validation = validateCurriculumForClient(c, client)
      return { curriculum: c, score, validation }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

/**
 * Trích xuất objectives cho session number cụ thể.
 * @param {object} curriculum
 * @param {number} sessionNumber
 * @returns {string[]}
 */
export function extractSessionObjectives(curriculum, sessionNumber) {
  const session = (curriculum.sessions || []).find((s) => s.number === sessionNumber)
  return session?.objectives || []
}

/**
 * Tìm buổi học kế tiếp dựa trên các buổi bệnh nhân đã hoàn thành.
 *
 * KHÔNG trả về gợi ý bài tập: giáo trình không soạn sẵn homework. Bài tập phụ
 * thuộc tình trạng từng bệnh nhân nên bác sĩ quyết định ở từng buổi — xem
 * `src/features/treatment/domain/homeworkPolicy.js`.
 *
 * @param {object} curriculum
 * @param {Array<{sessionNumber: number, status: string}>} completedSessions
 * @returns {{nextSession: number, reason: string}}
 */
export function nextSessionAfter(curriculum, completedSessions) {
  const completedNums = new Set(
    (completedSessions || [])
      .filter((h) => h.status === 'submitted' || h.status === 'graded' || h.status === 'completed')
      .map((h) => h.sessionNumber),
  )
  const nextSession = (curriculum.sessions || []).find((s) => !completedNums.has(s.number))

  if (!nextSession) {
    return {
      nextSession: curriculum.sessionCount,
      reason: 'Tất cả sessions đã hoàn thành. Có thể chuyển sang Self-Management Sessions.',
    }
  }

  return {
    nextSession: nextSession.number,
    reason: `Session tiếp theo: Buổi ${nextSession.number} — ${nextSession.title}`,
  }
}

/**
 * Tính % completion cho một curriculum dựa trên completed sessions.
 * @param {object} curriculum
 * @param {Array<{sessionNumber: number, status: string}>} completedSessions
 * @returns {number} 0-100
 */
export function calculateCurriculumProgress(curriculum, completedSessions) {
  const total = curriculum.sessionCount || curriculum.sessions?.length || 1
  const completed = (completedSessions ?? []).filter(
    (s) => s.status === 'completed' || s.status === 'graded',
  ).length
  return Math.min(100, Math.round((completed / total) * 100))
}

/** The manuals describe a flexible framework, not a dosing algorithm. */
export function recommendSessionCount(_severity, _population = 'adults') {
  return {
    recommended: null,
    min: 4,
    max: 8,
    reason:
      'Khung CBT ngắn hạn tham khảo gồm 4–8 buổi; tham vấn viên cùng thân chủ quyết định số buổi theo đánh giá, mục tiêu và tiến triển.',
    source: 'Provider Guide 2021, tr. 7–8; Therapist Guide 2008, tr. 6–7',
  }
}
