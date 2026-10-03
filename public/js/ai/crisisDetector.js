/**
 * @file Crisis detector — keyword scan tiếng Việt + sentiment cue.
 * Trả về severity (none/low/medium/high) + flagged terms.
 *
 * Khi HIGH: ẩn profile, chuyển thân chủ đến trang khủng hoảng
 * (đường dây nóng 111/115, khuyến khích tìm người thân).
 */
(function (global) {
  'use strict'

  const HIGH_RISK_KEYWORDS = [
    'tự tử', 'tự sát', 'kết thúc', 'chết', 'không muốn sống',
    'giết mình', 'tự làm hại', 'tự hại', 'tự gây thương',
    'cắt tay', 'nhảy lầu', 'uống thuốc', 'treo cổ',
  ]

  const MEDIUM_RISK_KEYWORDS = [
    'không còn ý nghĩa', 'vô vọng', 'tuyệt vọng', 'chán đời',
    'mệt mỏi với mọi thứ', 'muốn biến mất', 'không ai hiểu mình',
    'cô đơn quá', 'tại sao phải sống', 'buông bỏ',
  ]

  const LOW_RISK_KEYWORDS = [
    'buồn', 'lo lắng', 'căng thẳng', 'mất ngủ', 'mệt', 'áp lực',
  ]

  /**
   * @param {string} text
   * @returns {{severity: 'none'|'low'|'medium'|'high', flaggedTerms: string[], recommendation: string}}
   */
  function analyze(text) {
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

    if (flagged.some((f) => f.severity === 'high')) {
      return {
        severity: 'high',
        flaggedTerms: flagged.map((f) => f.term),
        recommendation: 'crisis-hotline',
      }
    }
    if (flagged.some((f) => f.severity === 'medium')) {
      return {
        severity: 'medium',
        flaggedTerms: flagged.map((f) => f.term),
        recommendation: 'priority-matching',
      }
    }
    if (flagged.length > 0) {
      return {
        severity: 'low',
        flaggedTerms: flagged.map((f) => f.term),
        recommendation: 'normal-matching',
      }
    }
    return { severity: 'none', flaggedTerms: [], recommendation: 'normal-matching' }
  }

  global.CBTai = global.CBTai || {}
  global.CBTai.crisis = { analyze, HIGH_RISK_KEYWORDS, MEDIUM_RISK_KEYWORDS }
})(window)
