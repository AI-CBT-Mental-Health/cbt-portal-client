/**
 * @file Counselor matching — xếp hạng counselors theo:
 *  1. Specialty match với nhu cầu của thân chủ (40%)
 *  2. Availability (20%)
 *  3. Rating (20%)
 *  4. Price hợp lý (10%)
 *  5. Course count (10%)
 */
(function (global) {
  'use strict'

  /**
   * @param {Array} counselors - Danh sách counselor
   * @param {{specialtyNeeded?: string[], phq9Score?: number, crisis?: boolean}} clientNeeds
   * @param {number} [limit=5]
   * @returns {Array} - Sorted by matchScore desc
   */
  function rank(counselors, clientNeeds, limit = 5) {
    const needed = (clientNeeds.specialtyNeeded || []).map((s) => s.toLowerCase())
    const phq = clientNeeds.phq9Score || 0
    const crisis = clientNeeds.crisis || false

    const scored = counselors.map((c) => {
      const breakdown = {
        specialty: scoreSpecialty(c, needed, crisis, phq),
        availability: c.available ? 1 : 0,
        rating: (c.rating || 0) / 5,
        price: scorePrice(c.pricePerSession || 0),
        courseCount: Math.min((c.courseCount || 0) / 5, 1),
      }
      const matchScore = (
        breakdown.specialty * 0.4 +
        breakdown.availability * 0.2 +
        breakdown.rating * 0.2 +
        breakdown.price * 0.1 +
        breakdown.courseCount * 0.1
      )
      return { ...c, matchScore: Math.round(matchScore * 100), breakdown }
    })

    scored.sort((a, b) => b.matchScore - a.matchScore)
    return scored.slice(0, limit)
  }

  function scoreSpecialty(counselor, needed, crisis, phq) {
    if (!needed.length && !crisis) return 0.6 // base score
    if (crisis && counselor.specialty.some((s) => /trầm cảm|khủng hoảng/i.test(s))) return 1
    const overlap = counselor.specialty.filter((s) =>
      needed.some((n) => s.toLowerCase().includes(n) || n.includes(s.toLowerCase())),
    ).length
    if (overlap >= 2) return 1
    if (overlap === 1) return 0.7
    return 0.2
  }

  function scorePrice(price) {
    if (price <= 0) return 0
    if (price <= 500000) return 1
    if (price <= 800000) return 0.85
    if (price <= 1100000) return 0.7
    return 0.5
  }

  /**
   * Helper: gợi ý specialty từ PHQ-9 score + text từ intake form.
   * @param {number} phq9Score
   * @param {string} [intakeText]
   * @returns {string[]}
   */
  function suggestSpecialty(phq9Score, intakeText) {
    const s = []
    if (phq9Score >= 15) s.push('Trầm cảm', 'Khủng hoảng tâm lý')
    else if (phq9Score >= 10) s.push('Trầm cảm', 'Lo âu')
    else if (phq9Score >= 5) s.push('Lo âu', 'Căng thẳng')
    else s.push('Hỗ trợ đồng đẳng', 'Tự chăm sóc')

    if (intakeText) {
      const t = intakeText.toLowerCase()
      if (/mất ngủ|insomnia/.test(t)) s.push('Mất ngủ')
      if (/mẹ|sau sinh|baby|trẻ sơ sinh/.test(t)) s.push('Trầm cảm sau sinh')
      if (/học|sinh viên|teen|thi/.test(t)) s.push('Trầm cảm tuổi teen')
      if (/gia đình|vợ|chồng|ly hôn/.test(t)) s.push('Xung đột gia đình')
      if (/công việc|burnout|stress/.test(t)) s.push('Burnout', 'Căng thẳng nghề nghiệp')
    }
    return [...new Set(s)]
  }

  global.CBTai = global.CBTai || {}
  global.CBTai.matcher = { rank, suggestSpecialty }
})(window)
