/**
 * @file matchingAnswer — pure helpers cho 2 dạng câu hỏi dựa trên `pairs`.
 *
 * VÌ SAO CẦN FILE NÀY (bug P0 — "Nối Distortion" không nối được):
 * Schema lưu MỘT `id` chung cho cả cột trái và cột phải:
 *   { id: 'quts-002-p1', left: 'Catastrophizing', right: 'Nếu trượt kỳ thi...' }
 * Player cũ ghi `mapping[selectedLeft] = rightPair.id` — nhưng `rightPair.id`
 * chính là `pair.id` của phần tử vừa click, nên mapping luôn là
 * `{ p1: 'p1', p2: 'p2' }` bất kể user click cột phải nào.
 * Hệ quả: (1) mọi nút cột phải đều "đã nối" ngay, (2) grader luôn trả đúng.
 *
 * CÁCH SỬA: sinh ra một id RIÊNG cho vế phải bằng hậu tố `::right`.
 * Player ghi `mapping[pair.id] = rightIdOf(pair)`, grader so cùng công thức.
 * KHÔNG đổi JSON schema → dữ liệu mẫu, excel parser, quiz cũ vẫn chạy được.
 *
 * Pure module: không import React, không import axios.
 */

/** Hậu tố phân biệt vế phải với vế trái. */
export const RIGHT_SUFFIX = '::right'

/** Marker trạng thái thẻ trong memory game. */
export const MEMORY_CARD_SUFFIX = { FIRST: '-1', SECOND: '-2' }
export const MEMORY_MATCHED = 'matched'

/**
 * Id của vế phải tương ứng với một pair.
 * @param {{ id: string }} pair
 * @returns {string}
 */
export function rightIdOf(pair) {
  return `${pair.id}${RIGHT_SUFFIX}`
}

/**
 * Id của 2 thẻ (face1/face2) thuộc một pair của memory game.
 * @param {{ id: string }} pair
 * @param {'FIRST'|'SECOND'} face
 * @returns {string}
 */
export function memoryCardIdOf(pair, face) {
  return `${pair.id}${MEMORY_CARD_SUFFIX[face]}`
}

/**
 * Answer mẫu (đáp án đúng) cho câu matching.
 * @param {{ id: string }[]} pairs
 * @returns {Record<string, string>} { [leftPairId]: rightId }
 */
export function matchingAnswerKey(pairs) {
  return Object.fromEntries(pairs.map((p) => [p.id, rightIdOf(p)]))
}

/**
 * Một cặp đã nối đúng hay chưa.
 * @param {Record<string, string>} ans - user answer
 * @param {{ id: string }} pair
 * @returns {boolean}
 */
export function isPairCorrect(ans, pair) {
  return ans?.[pair.id] === rightIdOf(pair)
}

/**
 * Tìm pair trái đang được nối tới vế phải này.
 * @param {Record<string, string>} ans
 * @param {string} rightId
 * @returns {{ id: string }|null}
 */
export function findLeftByRight(ans, rightId) {
  if (!ans || typeof ans !== 'object') return null
  const leftId = Object.keys(ans).find((k) => ans[k] === rightId)
  return leftId ? { id: leftId } : null
}

/**
 * Nối vế trái → vế phải. Tự động gỡ mapping cũ của cả hai bên để
 * không để lại mảo trùng (mỗi right chỉ được dùng cho 1 left).
 *
 * Immutability: luôn trả object MỚI, không mutate `ans`.
 *
 * @param {Record<string, string>} ans - answer hiện tại
 * @param {string} leftId
 * @param {string} rightId
 * @returns {Record<string, string>} answer mới
 */
export function linkPair(ans, leftId, rightId) {
  const next = { ...(ans || {}) }

  // Gỡ left nào khác đang chiếm right này (mỗi right chỉ được dùng cho 1 left).
  for (const key of Object.keys(next)) {
    if (key !== leftId && next[key] === rightId) delete next[key]
  }

  next[leftId] = rightId
  return next
}

/**
 * Bỏ một vế trái khỏi answer (gỡ luôn vế phải tương ứng).
 * @param {Record<string, string>} ans
 * @param {string} leftId
 * @returns {Record<string, string>}
 */
export function unlinkPair(ans, leftId) {
  const next = { ...(ans || {}) }
  delete next[leftId]
  return next
}

/**
 * Số cặp đã nối đúng / tổng số cặp.
 * @param {{ id: string }[]} pairs
 * @param {Record<string, string>} ans
 * @returns {{ correct: number, total: number, complete: boolean }}
 */
export function countMatchingProgress(pairs, ans) {
  const total = pairs?.length || 0
  const correct = (pairs || []).filter((p) => isPairCorrect(ans, p)).length
  return { correct, total, complete: total > 0 && correct === total }
}

/**
 * Đếm số cặp đã ghép trong memory game.
 * Player ghi `{ [cardId]: 'matched' }` cho CẢ 2 thẻ khi ghép đúng.
 * @param {{ id: string }[]} pairs
 * @param {Record<string, string>} ans
 * @returns {{ matched: number, total: number, complete: boolean }}
 */
export function countMemoryProgress(pairs, ans) {
  const total = pairs?.length || 0
  const matched = (pairs || []).filter(
    (p) => ans?.[memoryCardIdOf(p, 'FIRST')] === MEMORY_MATCHED,
  ).length
  return { matched, total, complete: total > 0 && matched === total }
}