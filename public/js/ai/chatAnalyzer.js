/**
 * @file Chat analyzer — phân tích sentiment + gợi ý CBT framework cho
 * thân chủ trong phiên trò chuyện ẩn danh với tham vấn viên.
 *
 * Các framework gợi ý: ABC model, Thought record, Grounding, Behavioral
 * activation, Cognitive restructuring.
 */
(function (global) {
  'use strict'

  const POSITIVE = ['vui', 'tốt', 'hạnh phúc', 'thoải mái', 'yêu đời', 'tuyệt', 'tốt lành', 'bình yên']
  const NEGATIVE = ['buồn', 'tệ', 'mệt', 'chán', 'lo lắng', 'sợ', 'cô đơn', 'căng thẳng', 'áp lực', 'khóc', 'tức giận']
  const ANXIETY = ['lo lắng', 'sợ', 'hồi hộp', 'tim đập nhanh', 'run rẩy', 'hoảng', 'panic', 'khó thở']
  const DEPRESSION = ['buồn', 'trống rỗng', 'vô vọng', 'tuyệt vọng', 'mất hứng thú', 'không muốn làm gì']
  const COGNITIVE_DISTORTIONS = [
    { pattern: /mọi người đều (ghét|không thích|chê|coi thường)/i, name: 'Mind reading' },
    { pattern: /(chắc chắn|nhất định) (sẽ|phải) (tệ|xấu|thất bại)/i, name: 'Fortune telling' },
    { pattern: /(luôn luôn|bao giờ cũng|không bao giờ) (thất bại|tệ|sai)/i, name: 'Overgeneralization' },
    { pattern: /toàn bộ|hoàn toàn|tất cả (đều|đều là)/i, name: 'All-or-nothing thinking' },
    { pattern: /(chỉ vì|vì) (một|mọi) (lỗi|sai|thất bại)/i, name: 'Personalization' },
    { pattern: /(thảm họa|tận thế|không chịu nổi|cuối cùng)/i, name: 'Catastrophizing' },
  ]

  /**
   * @param {string} text
   * @returns {{sentiment: 'positive'|'neutral'|'negative', dominant: string|null, distortions: string[], suggestedFrameworks: string[], aiReply: string}}
   */
  function analyze(text) {
    const t = (text || '').toLowerCase()

    let pos = 0, neg = 0, anx = 0, dep = 0
    POSITIVE.forEach((w) => { if (t.includes(w)) pos++ })
    NEGATIVE.forEach((w) => { if (t.includes(w)) neg++ })
    ANXIETY.forEach((w) => { if (t.includes(w)) anx++ })
    DEPRESSION.forEach((w) => { if (t.includes(w)) dep++ })

    let sentiment = 'neutral'
    if (pos > neg) sentiment = 'positive'
    else if (neg > pos) sentiment = 'negative'

    let dominant = null
    if (anx > dep && anx > 0) dominant = 'anxiety'
    else if (dep > 0) dominant = 'depression'
    else if (neg > 0) dominant = 'distress'

    const distortions = []
    COGNITIVE_DISTORTIONS.forEach((d) => {
      if (d.pattern.test(text)) distortions.push(d.name)
    })

    const frameworks = []
    if (dominant === 'anxiety') frameworks.push('Grounding 5-4-3-2-1', 'Hơi thở 4-7-8', 'Decatastrophizing')
    if (dominant === 'depression') frameworks.push('Behavioral activation', 'ABC model', 'Thought record')
    if (distortions.length > 0) frameworks.push('Cognitive restructuring')
    if (dominant === 'distress' && frameworks.length === 0) frameworks.push('Active listening', 'Validation')

    const aiReply = buildAIReply(sentiment, dominant, distortions)

    return { sentiment, dominant, distortions, suggestedFrameworks: frameworks, aiReply }
  }

  function buildAIReply(sentiment, dominant, distortions) {
    if (sentiment === 'positive') {
      return 'Tuyệt vời! Bạn có thể kể thêm điều gì đã giúp bạn cảm thấy tốt hôm nay không?'
    }
    if (dominant === 'anxiety') {
      return 'Mình nghe thấy bạn đang lo lắng. Hãy thử kỹ thuật Grounding: kể 5 thứ bạn thấy, 4 thứ bạn chạm, 3 thứ bạn nghe, 2 thứ bạn ngửi, 1 thứ bạn nếm. Bạn có muốn chia sẻ thêm về điều gì khiến bạn lo lắng nhất không?'
    }
    if (dominant === 'depression') {
      return 'Cảm ơn bạn đã chia sẻ. Mình thấy bạn đang trải qua giai đoạn khó khăn. Bạn có thể thử ghi lại 1 hoạt động nhỏ mang lại cho bạn cảm giác thành tựu hôm nay không? Dù nhỏ cũng được — như uống 1 cốc nước, ra khỏi giường...'
    }
    if (distortions.length > 0) {
      return `Mình nhận thấy có thể đang có 1 số "suy nghĩ tự động" trong câu chuyện của bạn (${distortions.join(', ')}). Bạn có muốn thử kỹ thuật thought record — viết ra suy nghĩ đó, bằng chứng ủng hộ và bác bỏ?`
    }
    return 'Cảm ơn bạn đã chia sẻ. Bạn có thể kể thêm về hoàn cảnh cụ thể khiến bạn cảm thấy như vậy không?'
  }

  global.CBTai = global.CBTai || {}
  global.CBTai.chat = { analyze }
})(window)
