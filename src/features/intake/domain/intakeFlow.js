/**
 * @file intakeFlow — biểu mẫu đánh giá ban đầu một bước (Narrative → 5P).
 *
 * Một biểu mẫu duy nhất gồm:
 *   1. consent — ba điều cần biết, trong đó nói rõ AI được gửi narrative.
 *   2. story   — câu chuyện tự do (30..4000 ký tự) kèm gợi ý kể chuyện.
 *   3. safety  — câu hỏi an toàn tức thì.
 *
 * Không còn bảng hỏi thang đo, không còn các bước mục tiêu/khả năng: server
 * đọc câu chuyện, sinh bản nháp 5P và tự suy ra chuyên môn cần thiết.
 *
 * Rủi ro: mức rủi ro KHÔNG phải lý do loại khỏi chăm sóc. Người dùng vẫn
 * hoàn tất đánh giá, vẫn thấy bản nháp 5P, vẫn tới `/client/counselors`; chỉ
 * kèm thêm cảnh báo hỗ trợ khẩn cấp.
 */

/** Độ dài narrative hợp lệ (sau trim), khớp với validation của backend. */
export const INTAKE_TEXT_MIN = 30
export const INTAKE_TEXT_MAX = 4000

/** Ba câu trả lời cho câu hỏi nguy hiểm tức thì. */
export const SAFETY_ANSWERS = ['no', 'yes', 'unsure']

/**
 * Gợi ý kể chuyện — giúp người dùng biết có thể kể gì mà không biến thành
 * một bảng hỏi. Mỗi gợi ý là một câu mở đầu, không bắt buộc trả lời.
 */
export const NARRATIVE_HINTS = [
  'Điều gì đang khiến bạn nặng lòng nhất lúc này?',
  'Nó bắt đầu từ khi nào, và thường xuất hiện khi nào?',
  'Giấc ngủ, ăn uống và sinh hoạt của bạn đang thế nào?',
  'Bạn đã thử cách nào, và điều gì khiến nó khó hơn?',
  'Ai là người bạn có thể nhờ khi mọi thứ quá sức?',
]

/**
 * Trạng thái ban đầu của biểu mẫu.
 *
 * @returns {{ consent: boolean, intakeText: string, safetyAnswer: string }}
 */
export function createInitialIntake() {
  return {
    consent: false,
    intakeText: '',
    safetyAnswer: '',
  }
}

/**
 * Người dùng đã trả lời an toàn chưa?
 *
 * @param {'no'|'yes'|'unsure'|''} safetyAnswer
 * @returns {boolean}
 */
export function isSafetyAnswered(safetyAnswer) {
  return SAFETY_ANSWERS.includes(safetyAnswer)
}

/**
 * Whether the user may submit with the data entered so far.
 *
 * @param {ReturnType<typeof createInitialIntake>} data
 * @returns {boolean}
 */
export function canSubmit(data) {
  const length = data.intakeText.trim().length
  return (
    Boolean(data.consent) &&
    length >= INTAKE_TEXT_MIN &&
    length <= INTAKE_TEXT_MAX &&
    isSafetyAnswered(data.safetyAnswer)
  )
}

/**
 * Người dùng có đang ở trong tình huống nguy hiểm tức thì không?
 *
 * Nguồn: câu trả lời của chính người dùng (`safetyAnswer === 'yes'`) hoặc
 * đánh giá rủi ro từ server (`immediateDanger`).
 *
 * @param {{ immediateDanger?: boolean, riskAssessment?: { immediateDanger?: boolean } } | null | undefined} formulation
 * @param {'no'|'yes'|'unsure'|''} [safetyAnswer]
 * @returns {boolean}
 */
export function hasImmediateDanger(formulation, safetyAnswer) {
  if (formulation?.immediateDanger) return true
  if (formulation?.riskAssessment?.immediateDanger) return true
  return safetyAnswer === 'yes'
}

/**
 * Mức rủi ro có cần cảnh báo khẩn cấp không?
 *
 * `high` và nguy hiểm tức thì đều cần hỗ trợ nhanh. Mức rủi ro KHÔNG loại
 * người dùng khỏi luồng chăm sóc.
 *
 * @param {{ riskAssessment?: { level?: string }, immediateDanger?: boolean } | null | undefined} formulation
 * @returns {boolean}
 */
export function isUrgentRisk(formulation) {
  if (!formulation) return false
  if (formulation.immediateDanger) return true
  if (formulation.riskAssessment?.immediateDanger) return true
  return formulation.riskAssessment?.level === 'high'
}

/**
 * Body for `POST /intake` (the `client_intakes` row the matcher reads).
 *
 * Chỉ gửi đúng 3 trường backend cần: `intakeText`, `safetyAnswer`, `consent`.
 * Không gửi `answers`/điểm thang đo — không còn bảng hỏi nào để client tự khai.
 *
 * @param {ReturnType<typeof createInitialIntake>} data
 * @returns {{ intakeText: string, safetyAnswer: string, consent: boolean }}
 */
export function buildSubmitPayload(data) {
  return {
    intakeText: data.intakeText.trim(),
    consent: data.consent === true,
    // Backend dùng `z.enum(...)` KHÔNG nullable — gửi `null` là 422. Giá trị
    // ngoài hợp đồng là lỗi lập trình, nên thay bằng giá trị hợp lệ thay vì
    // để lộ giá trị bịa. `canSubmit` đã chặn trường hợp chưa trả lời.
    safetyAnswer: isSafetyAnswered(data.safetyAnswer) ? data.safetyAnswer : 'no',
  }
}
