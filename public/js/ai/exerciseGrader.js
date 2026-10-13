/**
 * @file Exercise grader — rule-based grading cho BTVN CBT.
 * Trả về điểm 0-10 + feedback ngắn.
 */
(function (global) {
  'use strict'

  /**
   * @param {{type: string, answer: any, exercise: object}} params
   * @returns {{score: number, feedback: string, criteria: object}}
   */
  function grade({ type, answer, exercise }) {
    switch (type) {
      case 'abc-record':
        return gradeABC(answer)
      case 'thought-record':
        return gradeThoughtRecord(answer)
      case 'fear-hierarchy':
        return gradeFearHierarchy(answer)
      case 'mood-log':
        return gradeMoodLog(answer)
      case 'activity-schedule':
        return gradeActivitySchedule(answer)
      default:
        return genericGrade(answer, exercise)
    }
  }

  function gradeABC(answer) {
    let score = 0
    const criteria = { event: false, thought: false, feeling: false, consequence: false, detail: false }
    if (answer?.event && answer.event.length > 10) { score += 2; criteria.event = true }
    if (answer?.thought && answer.thought.length > 10) { score += 2; criteria.thought = true }
    if (answer?.feeling && answer.feeling.length > 5) { score += 2; criteria.feeling = true }
    if (answer?.consequence && answer.consequence.length > 10) { score += 2; criteria.consequence = true }
    if (answer?.feeling?.includes(',') || answer?.feeling?.split(' ').length > 3) {
      score += 2; criteria.detail = true
    }
    const feedback = score >= 8
      ? 'Xuất sắc! Bạn đã hoàn thành ABC record đầy đủ và chi tiết.'
      : score >= 6
        ? 'Tốt! Bạn đã ghi đủ 4 phần. Thử mô tả cảm xúc chi tiết hơn (cường độ, mức độ) ở lần sau.'
        : 'Bạn cần ghi đầy đủ 4 phần: Sự kiện, Suy nghĩ, Cảm xúc, Hệ quả. Mỗi phần nên có ít nhất 1-2 câu.'
    return { score, feedback, criteria }
  }

  function gradeThoughtRecord(answer) {
    let score = 0
    const criteria = { count: 0, distortions: 0, evidence: 0, reframe: 0 }
    if (Array.isArray(answer?.thoughts)) {
      criteria.count = Math.min(answer.thoughts.length, 5)
      score += criteria.count
      const distortions = answer.thoughts.filter((t) => t.distortion).length
      criteria.distortions = Math.min(distortions, 3)
      score += criteria.distortions
      const withEvidence = answer.thoughts.filter((t) => t.evidence_for || t.evidence_against).length
      criteria.evidence = Math.min(withEvidence, 3)
      score += criteria.evidence
      const reframe = answer.thoughts.filter((t) => t.balanced_thought).length
      criteria.reframe = Math.min(reframe, 2)
      score += criteria.reframe
    }
    const feedback = score >= 8
      ? 'Tuyệt vời! Bạn đã hoàn thành thought record rất chi tiết với distortion và bằng chứng.'
      : score >= 5
        ? 'Tốt! Hãy thử hoàn thành đủ 5 suy nghĩ và ghi rõ distortion + balanced thought cho mỗi cái.'
        : 'Bạn cần ghi ít nhất 3 suy nghĩ, mỗi cái có: tình huống, suy nghĩ, distortion, bằng chứng, balanced thought.'
    return { score, feedback, criteria }
  }

  function gradeFearHierarchy(answer) {
    if (!Array.isArray(answer?.hierarchy)) {
      return { score: 0, feedback: 'Chưa có hierarchy.', criteria: {} }
    }
    const h = answer.hierarchy
    let score = 0
    const criteria = { count: 0, sudScale: 0, gradation: 0 }
    criteria.count = Math.min(h.length, 10)
    score += criteria.count
    const suds = h.map((x) => x.sud).filter((x) => typeof x === 'number')
    if (suds.length === h.length) {
      criteria.sudScale = 1
      score += 2
      const sorted = [...suds].sort((a, b) => a - b)
      const isMonotonic = suds.every((v, i) => v === sorted[i])
      if (isMonotonic) {
        criteria.gradation = 2
        score += 2
      }
    }
    const feedback = score >= 12
      ? 'Hoàn hảo! Hierarchy rõ ràng, đánh SUD chi tiết, có gradation tốt.'
      : score >= 7
        ? 'Tốt! Bạn có hierarchy. Hãy đảm bảo SUD tăng dần đều từ thấp đến cao.'
        : 'Cần ít nhất 8-10 tình huống, đánh SUD 0-100 cho từng cái, sắp xếp tăng dần.'
    return { score, feedback, criteria }
  }

  function gradeMoodLog(answer) {
    if (!Array.isArray(answer?.logs)) {
      return { score: 0, feedback: 'Chưa có logs.', criteria: {} }
    }
    let score = 0
    const criteria = { days: 0, mood: 0, note: 0 }
    criteria.days = Math.min(answer.logs.length, 7)
    score += criteria.days
    if (answer.logs.every((l) => typeof l.mood === 'number' && l.mood >= 1 && l.mood <= 10)) {
      criteria.mood = 2
      score += 2
    }
    const withNotes = answer.logs.filter((l) => l.note && l.note.length > 10).length
    criteria.note = Math.min(withNotes, 3)
    score += criteria.note
    const feedback = score >= 10
      ? 'Tuyệt vời! Mood log đầy đủ 7 ngày, có ghi chú chi tiết.'
      : score >= 6
        ? 'Tốt! Bạn đã ghi mood. Cố gắng thêm ghi chú mô tả ngắn cho mỗi ngày.'
        : 'Cần ghi mood hằng ngày trong 7 ngày, mỗi ngày kèm ghi chú ngắn.'
    return { score, feedback, criteria }
  }

  function gradeActivitySchedule(answer) {
    if (!Array.isArray(answer?.activities)) {
      return { score: 0, feedback: 'Chưa có activities.', criteria: {} }
    }
    let score = 0
    const criteria = { count: 0, pleasure: 0, mastery: 0 }
    criteria.count = Math.min(answer.activities.length, 5)
    score += criteria.count
    if (answer.activities.every((a) => typeof a.pleasure === 'number')) {
      criteria.pleasure = 2
      score += 2
    }
    if (answer.activities.every((a) => typeof a.mastery === 'number')) {
      criteria.mastery = 2
      score += 2
    }
    const feedback = score >= 7
      ? 'Tốt! Activity schedule rõ ràng, có đánh giá pleasure & mastery.'
      : 'Cần liệt kê 5-10 hoạt động trong ngày, đánh giá pleasure (0-10) và mastery (0-10) cho mỗi cái.'
    return { score, feedback, criteria }
  }

  function genericGrade(answer, exercise) {
    const text = JSON.stringify(answer || {})
    if (text.length > 100) {
      return { score: 7, feedback: 'Bạn đã hoàn thành bài tập. Tham vấn viên sẽ phản hồi chi tiết.', criteria: { length: true } }
    }
    return { score: 4, feedback: 'Bài tập còn quá ngắn. Hãy viết chi tiết hơn.', criteria: {} }
  }

  global.CBTai = global.CBTai || {}
  global.CBTai.grader = { grade }
})(window)
