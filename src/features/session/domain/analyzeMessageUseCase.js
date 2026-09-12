// Use-case thuần: AI gợi ý CBT cho 1 message.
// Trong thực tế use-case này sẽ gọi AI backend hoặc NLP service.
// Ở giai đoạn setup, để MOCK để dev FE không bị block.

/**
 * @typedef {import('./session').Message} Message
 * @typedef {import('./session').AiAnalysis} AiAnalysis
 */

/**
 * @param {Message} _message
 * @returns {AiAnalysis}
 */
export function analyzeMessageUseCase(_message) {
  // TODO: thay bằng call tới AI service. Hiện trả về mock để demo UI.
  return {
    cognitiveDistortions: ['catastrophizing'],
    emotions: ['anxiety'],
    riskScore: 0.2,
    cbtSuggestions: [
      'Hỏi người dùng: "Bằng chứng nào ủng hộ/ngược lại suy nghĩ này?"',
      'Thử thách: xác định lại tình huống theo hướng trung lập hơn.',
    ],
  }
}
