/**
 * @file Handout execution engine — pure module, no React/axios.
 * - executeHandout(handoutId, formData): validates + computes outputs
 * - generateRubric: AI-suggested grading cho counselor
 * - computeExerciseSummary: tổng kết cho client
 */

import { getHandout, validateSubmission, calculateThoughtRecordDelta, calculateMoodImprovement } from './handouts'

/**
 * Execute một handout submission.
 * @param {string} handoutId
 * @param {object} formData
 * @returns {{valid: boolean, errors: string[], outputs: object, summary: string, moodDelta: object|null}}
 */
export function executeHandout(handoutId, formData) {
  const handout = getHandout(handoutId)
  const validation = validateSubmission(handout, formData)

  if (!validation.valid) {
    return {
      valid: false,
      errors: validation.errors,
      outputs: {},
      summary: 'Vui lòng hoàn thành các trường bắt buộc',
      moodDelta: null,
    }
  }

  const outputs = computeOutputs(handout, formData)
  const summary = generateSummary(handout, outputs, formData)
  const moodDelta = computeMoodDelta(handout, formData)

  return { valid: true, errors: [], outputs, summary, moodDelta }
}

/**
 * Tính các output values cho handout tùy loại.
 */
function computeOutputs(handout, formData) {
  const outputs = {}

  if (handout.id === 'thought-record-3col') {
    outputs.hasAutomaticThought = !!formData.automaticThought?.trim()
    outputs.wordCount = (formData.automaticThought || '').trim().split(/\s+/).length
  }

  if (handout.id === 'thought-record-7col') {
    outputs.hasEvidenceFor = !!formData.evidenceFor?.trim()
    outputs.hasEvidenceAgainst = !!formData.evidenceAgainst?.trim()
    outputs.hasAlternativeThought = !!formData.alternativeThought?.trim()
    outputs.completed = outputs.hasEvidenceFor && outputs.hasEvidenceAgainst && outputs.hasAlternativeThought
  }

  if (handout.id === 'abc-functional') {
    outputs.hasLongTerm = !!formData.longTermConsequence?.trim()
  }

  if (handout.id === 'activities-checklist') {
    outputs.selectedCount = Array.isArray(formData.selectedActivities) ? formData.selectedActivities.length : 0
  }

  if (handout.id === 'solved-problem-solving') {
    outputs.allStepsCompleted =
      !!formData.specificProblem && !!formData.openMind && !!formData.listSolutions &&
      !!formData.prosAndCons && !!formData.verify && !!formData.enact
    outputs.worked = formData.decide === 'YES'
  }

  if (handout.id === 'rating-moods') {
    const moods = [formData.mood1, formData.mood2, formData.mood3, formData.mood4]
      .filter((m) => m !== '' && m != null)
      .map(Number)
      .filter((m) => Number.isFinite(m))
    outputs.eventCount = [formData.event1, formData.event2, formData.event3, formData.event4]
      .filter((e) => !!e?.trim()).length
    outputs.avgMood = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : 0
  }

  if (handout.id === 'mood-monitoring-chart') {
    // already complex — basic count
    outputs.tracked = true
  }

  return outputs
}

/**
 * Generate human-readable summary.
 */
function generateSummary(handout, outputs, formData) {
  switch (handout.id) {
    case 'thought-record-3col':
      return `Bạn đã ghi nhận suy nghĩ tự động dài ${outputs.wordCount || 0} từ.`
    case 'thought-record-7col':
      return outputs.completed
        ? 'Thought Record 7-cột đã hoàn thành đầy đủ. Tốt lắm!'
        : 'Vui lòng hoàn thành Evidence For/Against và Alternative Thought.'
    case 'abc-functional':
      return outputs.hasLongTerm
        ? 'Bạn đã phân tích ABC đầy đủ bao gồm hậu quả dài hạn.'
        : 'Vui lòng phân tích hậu quả dài hạn.'
    case 'activities-checklist':
      return `Bạn đã chọn ${outputs.selectedCount} hoạt động. Hãy chọn ít nhất 10 để đa dạng hóa BA.`
    case 'solved-problem-solving':
      return outputs.allStepsCompleted
        ? outputs.worked
          ? 'SOLVED hoàn thành và giải pháp đã hiệu quả!'
          : 'SOLVED hoàn thành nhưng giải pháp chưa hiệu quả. Hãy thử giải pháp khác.'
        : 'Vui lòng hoàn thành đủ 6 bước SOLVED.'
    case 'rating-moods':
      return `Bạn đã đánh giá ${outputs.eventCount} sự kiện với tâm trạng trung bình ${Math.round(outputs.avgMood || 0)}/100.`
    case 'tensing-pmr':
    case 'deep-breathing':
    case 'imagery-scripts':
      return 'Bạn đã hoàn thành buổi tập. Hãy tiếp tục luyện tập hằng ngày để đạt hiệu quả.'
    case 'bridging-sessions':
      return 'Bridging sessions đã hoàn thành. Sẵn sàng cho buổi trị liệu.'
    case 'self-management-guide':
      return 'Bạn đã tự đánh giá self-management. Tiếp tục áp dụng các kỹ năng đã học.'
    case 'exposure-hierarchy':
      return 'Bạn đã xây dựng tháp các tình huống sợ. Hãy bắt đầu từ bậc thấp nhất.'
    case 'cognitive-model':
      return 'Bạn đã mô tả một tình huống qua 4 thành phần CBT.'
    case 'helpful-questions':
      return 'Bạn đã thực hành Socratic questioning.'
    case 'unhelpful-thinking-styles':
      return 'Bạn đã nhận diện các distortions. Tốt lắm!'
    case 'pros-cons':
      return 'Phân tích ưu/nhược điểm đã hoàn thành.'
    case 'mood-behavior-chart':
      return 'Bạn đã đọc về mối liên hệ tâm trạng - hành vi.'
    default:
      return 'Hoàn thành.'
  }
}

/**
 * Tính mood delta cho thought records.
 */
function computeMoodDelta(handout, formData) {
  if (handout.id === 'thought-record-7col') {
    return calculateThoughtRecordDelta(formData)
  }
  if (handout.id === 'rating-moods') {
    return null
  }
  return null
}

/**
 * Generate AI-suggested rubric cho counselor grading.
 * @param {string} handoutId
 * @param {object} formData
 * @returns {{score: number, maxScore: number, feedback: string, criteria: object[]}}
 */
export function generateRubric(handoutId, formData) {
  const handout = getHandout(handoutId)
  if (!handout) return { score: 0, maxScore: 10, feedback: 'Handout không tồn tại', criteria: [] }

  const criteria = []
  let score = 0
  const maxScore = 10

  // Generic: check required fields filled. Schema hỗ trợ cả `id` (mới) và
  // `key` (cũ) — tránh schema nào quên một trong hai thì rubric báo 0.
  for (const field of handout.fields || []) {
    if (!field.required) continue
    const fieldKey = field.key ?? field.id
    const value = formData?.[fieldKey]
    const filled =
      value !== undefined && value !== null && value !== '' && !(Array.isArray(value) && value.length === 0)
    criteria.push({ key: fieldKey, label: field.label, filled })
    if (filled) score += 1
  }

  // Bonus: depth of thought
  let bonus = 0
  if (handout.id === 'thought-record-7col' && formData?.alternativeThought?.length > 50) {
    bonus = 1
  }
  if (handout.id === 'abc-functional' && formData?.longTermConsequence?.length > 30) {
    bonus = 1
  }
  if (handout.id === 'solved-problem-solving' && formData?.listSolutions?.length > 100) {
    bonus = 1
  }

  score = Math.min(maxScore, score + bonus)

  const feedback = generateFeedback(score, maxScore, handoutId, formData)

  return { score, maxScore, feedback, criteria }
}

/**
 * Generate feedback string dựa trên score.
 */
function generateFeedback(score, maxScore, handoutId, formData) {
  const pct = score / maxScore
  if (pct >= 0.9) {
    if (handoutId === 'thought-record-7col') {
      const delta = calculateThoughtRecordDelta(formData)
      if (delta.improvement) {
        return `Xuất sắc! Bạn đã hoàn thành thought record kỹ lưỡng và tâm trạng cải thiện từ ${delta.beforeMood} xuống ${delta.afterMood}.`
      }
    }
    return 'Hoàn thành xuất sắc! Bạn đã làm chủ kỹ thuật này.'
  }
  if (pct >= 0.7) return 'Làm tốt! Một vài chỗ có thể đi sâu hơn.'
  if (pct >= 0.5) return 'Đạt yêu cầu cơ bản. Hãy thử phân tích sâu hơn ở buổi sau.'
  return 'Cần bổ sung thêm chi tiết. Hãy thảo luận với tham vấn viên.'
}

/**
 * Tổng kết exercise cho client view.
 * @param {string} handoutId
 * @param {object} formData
 * @param {object|null} grade
 * @returns {string}
 */
export function computeExerciseSummary(handoutId, formData, grade) {
  const parts = []
  const result = executeHandout(handoutId, formData)
  if (result.valid) {
    parts.push(result.summary)
  }
  if (grade) {
    parts.push(`Điểm: ${grade.score}/10 — ${grade.feedback}`)
  }
  return parts.join(' | ')
}

/**
 * So sánh mood before/after across multiple sessions của một client.
 * @param {Array<{sessionNumber: number, before: number, after: number}>} sessions
 * @returns {{trend: 'improving'|'stable'|'worsening', avgImprovement: number}}
 */
export function analyzeMoodTrend(sessions) {
  if (!sessions?.length) return { trend: 'stable', avgImprovement: 0 }
  const improvements = sessions
    .filter((s) => s.before != null && s.after != null)
    .map((s) => s.before - s.after)

  if (!improvements.length) return { trend: 'stable', avgImprovement: 0 }
  const avg = improvements.reduce((a, b) => a + b, 0) / improvements.length

  if (avg > 5) return { trend: 'improving', avgImprovement: Math.round(avg) }
  if (avg < -5) return { trend: 'worsening', avgImprovement: Math.round(avg) }
  return { trend: 'stable', avgImprovement: Math.round(avg) }
}
