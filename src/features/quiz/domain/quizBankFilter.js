/**
 * @file quizBankFilter — lọc & thống kê kho câu hỏi.
 *
 * Pure module, tách khỏi component để test được: đây là nơi dễ sinh lỗi lặp
 * thư viện vì cùng 1 câu có thể nằm trong quiz nhưng chưa nằm trong kho.
 *
 * Không import React, không đọc localStorage.
 */

/** Nhóm câu hỏi theo chủ đề CBT — dùng cho bộ lọc và gợi ý khi soạn. */
export const TOPIC_GROUPS = [
  { id: 'cognitive-distortions', label: 'Nhận thức sai lệch' },
  { id: 'thought-record', label: 'Thought Record' },
  { id: 'relaxation', label: 'Thư giãn (PMR, thở)' },
  { id: 'behavioral', label: 'Hành vi (ABC, SOLVED)' },
  { id: 'exposure', label: 'Phơi nhiễm' },
  { id: 'general-cbt', label: 'CBT tổng quan' },
  { id: 'other', label: 'Khác' },
]

/**
 * Suy ra chủ đề từ nội dung câu hỏi.
 *
 * VÌ SAO SUY RA THAY VÌ BẮT NGƯỜI DÙNG CHỌN: hầu hết câu trong kho được tạo
 * từ `generateQuizFromText` (AI) hoặc copy từ builder cũ — không có trường
 * topic. Bắt họ tick tay mỗi câu là thêm ma sát không đổi lại gì.
 *
 * @param {object} question
 * @returns {string} id trong TOPIC_GROUPS
 */
export function inferTopic(question) {
  if (question?.topic && TOPIC_GROUPS.some((g) => g.id === question.topic)) {
    return question.topic
  }
  const hay = `${question?.prompt || ''} ${question?.explanation || ''} ${question?.front || ''}`.toLowerCase()
  // `All-or-Nothing` trong dữ liệu thật hay bị viết cụt ("All-or-N"), nên
  // chỉ cần khớp tiền tố `all-or-n` là đủ — không đòi hậu tố "othing".
  if (
    /distortion|all[-\s]?or[-\s]?n|catastroph|overgeneral|mind reading|should[-\s]?statements?|emotional reasoning|personaliz|disqualifying positive/.test(
      hay,
    )
  ) {
    return 'cognitive-distortions'
  }
  if (/thought record|evidence for|evidence against|alternative thought|hot thought/.test(hay)) {
    return 'thought-record'
  }
  if (/relax|pmr|muscle|breath|thở|thư giãn|relaxation/.test(hay)) return 'relaxation'
  if (/\babc\b|antecedent|consequence|solved|problem solving|giải quyết vấn đề/.test(hay)) {
    return 'behavioral'
  }
  if (/exposure|phơi nhiễm|habituation|sud|hierarchy|sợ\b/.test(hay)) return 'exposure'
  if (/cbt|agenda|bridging|bridging session|mood|short.term|consequence/.test(hay)) {
    return 'general-cbt'
  }
  return 'other'
}

/**
 * Tóm tắt 1 câu để hiển thị trong danh sách (preview ngắn, đủ nhận diện).
 *
 * @param {object} q
 * @returns {string}
 */
export function questionPreview(q) {
  const direct = q?.prompt || q?.front || q?.text
  if (direct) return String(direct)
  if (q?.type === 'matching' && q.pairs?.length) {
    return q.pairs.map((p) => `${p.left} → ${p.right}`).slice(0, 3).join(' · ')
  }
  if (q?.options?.length) return q.options.map((o) => o.text).slice(0, 4).join(' · ')
  return '(chưa có nội dung)'
}

/**
 * Lọc kho câu hỏi.
 *
 * @param {object[]} questions
 * @param {object} [filters] - { type, topic, search }
 * @returns {object[]}
 */
export function filterBankQuestions(questions, filters = {}) {
  const { type, topic, search } = filters
  const q = search?.trim().toLowerCase()
  return (questions || []).filter((item) => {
    if (type && type !== 'all' && item.type !== type) return false
    if (topic && topic !== 'all' && inferTopic(item) !== topic) return false
    if (q) {
      const hay = `${questionPreview(item)} ${item.explanation || ''}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

/**
 * Thống kê theo dạng câu hỏi — hiển thị dạng thanh ngang để tham vấn viên thấy
 * ngay kho của mình đang thiên lệch về dạng nào.
 *
 * @param {object[]} questions
 * @returns {{type: string, count: number}[]}
 */
export function countByType(questions) {
  const map = new Map()
  for (const q of questions || []) {
    map.set(q.type, (map.get(q.type) || 0) + 1)
  }
  return [...map.entries()]
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)
}

/**
 * Chọn ngẫu nhiên N câu — dùng khi tạo bài từ kho.
 *
 * @param {object[]} questions
 * @param {number} count
 * @returns {object[]}
 */
export function pickRandom(questions, count) {
  const pool = [...(questions || [])]
  const out = []
  const n = Math.min(count, pool.length)
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(Math.random() * pool.length)
    out.push(pool.splice(idx, 1)[0])
  }
  return out
}
