/**
 * @file Crisis detector — port từ public/js/ai/crisisDetector.js.
 * Keyword scan tiếng Việt + sentiment cue. Trả severity (none/low/medium/high) + flagged terms + escalation actions.
 *
 * Update Phase 0.3 (Brief CBT Clinical Integration): thêm hard-block action cho high severity,
 * Vietnam hotline routing, location-aware escalation.
 */

import { escalateToEmergency, suggestHotlines } from '@/features/crisis/domain/safetyPlan'

const HIGH_RISK_KEYWORDS = [
  'tự tử', 'tự sát', 'kết thúc', 'chết', 'không muốn sống',
  'giết mình', 'tự làm hại', 'tự hại', 'tự gây thương',
  'cắt tay', 'nhảy lầu', 'uống thuốc', 'treo cổ',
  'tự đốt', 'đâm mình', 'nhảy cầu', 'nhảy sông',
  'không đáng sống', 'thà chết', 'muốn chết',
]

const MEDIUM_RISK_KEYWORDS = [
  'không còn ý nghĩa', 'vô vọng', 'tuyệt vọng', 'chán đời',
  'mệt mỏi với mọi thứ', 'muốn biến mất', 'không ai hiểu mình',
  'cô đơn quá', 'tại sao phải sống', 'buông bỏ',
  'đầu hàng', 'bất lực', 'không còn đường',
]

const LOW_RISK_KEYWORDS = [
  'buồn', 'lo lắng', 'căng thẳng', 'mất ngủ', 'mệt', 'áp lực',
]

/**
 * @typedef {'none'|'low'|'medium'|'high'} CrisisSeverity
 */

/**
 * Detect crisis từ text.
 * @param {string} text
 * @param {object} [context] — { location, hasSafetyPlan, language }
 * @returns {{
 *   severity: CrisisSeverity,
 *   flaggedTerms: string[],
 *   recommendation: string,
 *   actions: Array,
 *   hotlines: Array,
 *   hardBlock: boolean
 * }}
 */
export function detectCrisis(text, context = {}) {
  const t = (text || '').toLowerCase()
  const flagged = []

  for (const k of HIGH_RISK_KEYWORDS) {
    if (t.includes(k)) flagged.push({ term: k, severity: 'high' })
  }
  for (const k of MEDIUM_RISK_KEYWORDS) {
    if (t.includes(k)) flagged.push({ term: k, severity: 'medium' })
  }
  for (const k of LOW_RISK_KEYWORDS) {
    if (t.includes(k)) flagged.push({ term: k, severity: 'low' })
  }

  let severity = 'none'
  let recommendation = 'normal-matching'

  if (flagged.some((f) => f.severity === 'high')) {
    severity = 'high'
    recommendation = 'crisis-hotline'
  } else if (flagged.some((f) => f.severity === 'medium')) {
    severity = 'medium'
    recommendation = 'priority-matching'
  } else if (flagged.length > 0) {
    severity = 'low'
    recommendation = 'normal-matching'
  }

  // Get escalation actions + hotlines
  const actions = escalateToEmergency(severity, context)
  const hotlines = severity === 'none' ? [] : suggestHotlines(context)

  // Hard-block: when severity is high → user cannot continue using chat/intake
  const hardBlock = severity === 'high'

  return {
    severity,
    flaggedTerms: flagged.map((f) => f.term),
    recommendation,
    actions,
    hotlines,
    hardBlock,
  }
}

/**
 * Check if PHQ-9 result triggers hard-block (per user choice in plan).
 * @param {{score: number, crisis: boolean}} phqResult
 * @returns {boolean}
 */
export function shouldHardBlockFromPhq(phqResult) {
  if (!phqResult) return false
  return phqResult.crisis || phqResult.score >= 15
}

/**
 * Check crisis risk từ nhiều text fields.
 * @param {string[]} texts
 * @param {object} [context]
 * @returns {object}
 */
export function detectCrisisFromMultiple(texts, context = {}) {
  const combined = (texts || []).filter(Boolean).join(' ')
  return detectCrisis(combined, context)
}

/**
 * Format hotline suggestion cho chat UI.
 */
export function formatHotlineMessage(hotlines) {
  if (!hotlines?.length) return ''
  return hotlines
    .slice(0, 3)
    .map((h) => `📞 ${h.name}: ${h.phone}`)
    .join('\n')
}