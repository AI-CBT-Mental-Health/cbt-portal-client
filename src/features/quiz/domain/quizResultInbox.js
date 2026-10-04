/**
 * @file quizResultInbox — thuần logic lọc/nhóm assignment cho tab "Kết quả quiz".
 *
 * Tách ra domain (pure) vì đây là nơi dễ sai nhất: seed `quiz-assignments.json`
 * dùng `therapistId: "therapist-1"` còn user đang đăng nhập là `t-001` (xem
 * `src/core/idBridge.js`), nên so trực tiếp `===` sẽ luôn cho danh sách rỗng.
 *
 * Pure module: không import React, không import axios.
 */

import { isSameCounselor } from '@/core/idBridge'

/**
 * @typedef {object} InboxAssignment
 * @property {string} id
 * @property {string} quizId
 * @property {string} [quizTitle]
 * @property {string} [title]
 * @property {string} clientName
 * @property {string} [therapistId]
 * @property {'assigned'|'in_progress'|'completed'|'overdue'} status
 * @property {number|null} [score]
 * @property {string} [dueDate]
 * @property {string} [completedAt]
 */

/** Trạng thái → nhãn + màu badge. */
export const INBOX_STATUS = {
  completed: { label: 'Đã nộp', variant: 'success', icon: '✓' },
  in_progress: { label: 'Đang làm', variant: 'info', icon: '◐' },
  assigned: { label: 'Chờ nộp', variant: 'warning', icon: '○' },
  overdue: { label: 'Quá hạn', variant: 'danger', icon: '!' },
}

/** Tên bài: seed dùng `quizTitle`, bài giao qua UI dùng `title`. */
export function assignmentTitle(a) {
  return a?.quizTitle || a?.title || 'Bài tập'
}

/**
 * Lọc assignment theo tham vấn viên đang đăng nhập.
 *
 * @param {InboxAssignment[]} assignments
 * @param {string} [userId] - `getCurrentUser()?.id`
 * @returns {InboxAssignment[]}
 */
export function filterByCounselor(assignments, userId) {
  if (!userId) return []
  return (assignments || []).filter((a) => isSameCounselor(a.therapistId, userId))
}

/**
 * Lọc theo tab con đang chọn.
 *
 * @param {InboxAssignment[]} assignments - đã qua `filterByCounselor`
 * @param {'all'|'completed'|'in_progress'|'assigned'} tab
 * @returns {InboxAssignment[]}
 */
export function filterByTab(assignments, tab) {
  const list = assignments || []
  if (tab === 'all') return list
  return list.filter((a) => a.status === tab)
}

/**
 * Có chi tiết từng câu không (do bệnh nhân nộp trong app mới có).
 *
 * @param {import('@/data/mockQuizResults').StoredResult|null} result
 * @returns {boolean}
 */
export function hasPerQuestion(result) {
  return Array.isArray(result?.perQuestion) && result.perQuestion.length > 0
}

/**
 * Cột điểm hiển thị: ưu tiên điểm từ kết quả chi tiết, thiếu thì lấy `score`
 * trên assignment.
 *
 * @param {InboxAssignment} a
 * @param {import('@/data/mockQuizResults').StoredResult|null} result
 * @returns {number|null}
 */
export function displayedScore(a, result) {
  if (hasPerQuestion(result)) return result.percent ?? a?.score ?? null
  return a?.score ?? null
}

/**
 * Bảng id → nhãn đọc được cho 1 câu hỏi, gom từ mọi nguồn option có thể có
 * (xem `quizSchema.js`): `options` (mcq/multi), `items` (ordering), `pairs`
 * (matching/memory), `hotspots` (hotspot), `segments` (wheel), `scale` (likert),
 * `blanks` (fillblank), `wordPool`/`correctSequence` (wordbank).
 *
 * Riêng `audio`/`video` gom từ `answer` lồng bên trong.
 *
 * @param {object} [question]
 * @returns {Record<string, string>}
 */
function buildLabelIndex(question) {
  /** @type {Record<string, string>} */
  const index = {}

  /** @param {unknown} list @param {string} key */
  const addAll = (list, key) => {
    if (!Array.isArray(list)) return
    for (const item of list) {
      if (item && typeof item === 'object' && typeof item.id === 'string' && item[key] != null) {
        index[item.id] = String(item[key])
      }
    }
  }

  addAll(question?.options, 'text')
  addAll(question?.items, 'text')
  addAll(question?.segments, 'text')
  addAll(question?.hotspots, 'label')
  addAll(question?.scale, 'label')

  // `pairs`/`blanks` không có nhãn riêng — hiển thị chính vì bản thân nó.
  if (Array.isArray(question?.pairs)) {
    for (const p of question.pairs) {
      if (!p || typeof p.id !== 'string') continue
      index[p.id] = p.left != null ? `${p.left} → ${p.right}` : p.right
    }
  }
  if (Array.isArray(question?.blanks)) {
    for (const b of question.blanks) {
      if (b && typeof b.id === 'string') index[b.id] = b.correctAnswers?.[0] ?? 'Chỗ trống'
    }
  }
  if (Array.isArray(question?.wordPool)) {
    for (const w of question.wordPool) {
      if (typeof w === 'string') index[w] = w
    }
  }
  if (Array.isArray(question?.correctSequence)) {
    for (const w of question.correctSequence) {
      if (typeof w === 'string') index[w] = w
    }
  }

  // likert: `scale` là mảng chuỗi, không phải object.
  if (Array.isArray(question?.scale)) {
    question.scale.forEach((label, i) => {
      if (typeof label === 'string') index[`${i + 1}`] = label
    })
  }

  // audio/video: câu hỏi thật nằm trong `answer`.
  if (question?.answer && typeof question.answer === 'object') {
    Object.assign(index, buildLabelIndex(question.answer))
  }

  return index
}

/**
 * Rút gọn 1 giá trị trả lời về chuỗi đọc được.
 *
 * Quan trọng: `perQuestion.userAnswer` lưu **id** option (`q7c-001-o1`) chứ
 * không phải text — nếu in thẳng ra, tham vấn viên thấy mã kỹ thuật thay vì
 * nội dung bệnh nhân đã chọn. Hàm này tra `index` để thay id bằng nhãn; id không
 * có trong `index` thì giữ nguyên thay vì bịa nội dung.
 *
 * @param {unknown} answer
 * @param {Record<string, string>} [index]
 * @returns {string}
 */
export function formatAnswer(answer, index = {}) {
  if (answer === null || answer === undefined || answer === '') return '—'
  if (typeof answer === 'boolean') return answer ? 'Đúng' : 'Sai'
  if (typeof answer === 'number') return String(answer)
  if (typeof answer === 'string') return index[answer] ?? answer
  if (Array.isArray(answer)) {
    return answer.length ? answer.map((x) => formatAnswer(x, index)).join(', ') : '—'
  }
  if (typeof answer === 'object') {
    const v = /** @type {Record<string, unknown>} */ (answer)
    if (v.id != null && index[String(v.id)] != null) return index[String(v.id)]
    if (typeof v.value === 'string' || typeof v.value === 'number') {
      return String(v.value)
    }
    if (typeof v.text === 'string') return v.text
    return JSON.stringify(answer)
  }
  return String(answer)
}

/**
 * Nhãn đọc được cho cả 2 vế (câu trả lời + đáp án đúng) của 1 câu.
 *
 * @param {object} perQuestion - 1 phần tử của `result.perQuestion`
 * @param {object} [question] - câu hỏi gốc, dùng để tra id → text
 * @returns {{ answer: string, correct: string|null, hasCorrect: boolean }}
 */
export function describeAnswer(perQuestion, question) {
  const index = buildLabelIndex(question)
  return {
    answer: formatAnswer(perQuestion?.userAnswer, index),
    correct:
      perQuestion?.correctAnswer !== undefined
        ? formatAnswer(perQuestion.correctAnswer, index)
        : null,
    hasCorrect: perQuestion?.correctAnswer !== undefined,
  }
}
