/**
 * @file intakeFlow — wizard đánh giá ban đầu theo mô hình 5P (Narrative → 5P).
 *
 * Luồng mới (4 bước) thay cho bảng hỏi PHQ-9:
 *   1. consent — ba điều cần biết, trong đó nói rõ AI được gửi narrative.
 *   2. story — câu chuyện tự do (30..4000 ký tự) + câu hỏi an toàn + nhóm tuổi.
 *   3. goals — mục tiêu chính + mục tiêu vận hành.
 *   4. suitability — động lực, thời gian, hỗ trợ xã hội.
 *
 * PHQ-9 vẫn tồn tại ở feature `phq9` (dùng cho screening độc lập), nhưng
 * KHÔNG còn là điều kiện bắt buộc của luồng intake này.
 *
 * Rủi ro: mức rủi ro KHÔNG phải lý do loại khỏi chăm sóc. Người dùng vẫn
 * hoàn tất intake, vẫn thấy bản nháp 5P, vẫn tới `/client/counselors`; chỉ
 * kèm thêm cảnh báo hỗ trợ khẩn cấp.
 */

/** Số bước của wizard. */
export const TOTAL_STEPS = 4

/** Step metadata: `title` is the short name shown in the progress label. */
export const STEPS = [
  { key: 'consent', title: 'Mở đầu' },
  { key: 'story', title: 'Câu chuyện' },
  { key: 'goals', title: 'Hướng đi' },
  { key: 'suitability', title: 'Khả năng' },
]

/** Độ dài narrative hợp lệ (sau trim), khớp với validation của backend. */
export const INTAKE_TEXT_MIN = 30
export const INTAKE_TEXT_MAX = 4000

/** Ba nhóm tuổi mà backend chấp nhận. */
export const AGE_GROUPS = ['adolescent', 'adult', 'older']

/** Ba câu trả lời cho câu hỏi nguy hiểm tức thì. */
export const SAFETY_ANSWERS = ['no', 'yes', 'unsure']

export function createInitialIntake() {
  return {
    consent: false,
    intakeText: '',
    safetyAnswer: '',
    ageGroup: '',
    lifestyle: { sleep: '', exercise: '', socialSupport: '' },
    goals: { broadGoal: '', operationalGoals: [] },
    suitability: { motivation: 0, timeCommitment: '', socialSupport: 0 },
  }
}

/**
 * Whether the user may leave `step` (1-based) with the data entered so far.
 * @param {number} step
 * @param {ReturnType<typeof createInitialIntake>} data
 */
export function canProceed(step, data) {
  switch (step) {
    case 1:
      return data.consent
    case 2:
      return (
        data.intakeText.trim().length >= INTAKE_TEXT_MIN &&
        data.intakeText.trim().length <= INTAKE_TEXT_MAX &&
        SAFETY_ANSWERS.includes(data.safetyAnswer) &&
        AGE_GROUPS.includes(data.ageGroup)
      )
    case 3:
      return data.goals.broadGoal.trim().length > 0
    case 4:
      return data.suitability.motivation > 0 && Boolean(data.suitability.timeCommitment)
    default:
      return false
  }
}

/**
 * Người dùng có đang ở trong tình huống nguy hiểm tức thì không?
 *
 * Nguồn: câu trả lời của chính người dùng (`safetyAnswer === 'yes'`) hoặc
 * đánh giá rủi ro từ server (`immediateDanger`).
 *
 * @param {{ immediateDanger?: boolean } | null | undefined} formulation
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
 */
export function isUrgentRisk(formulation) {
  if (!formulation) return false
  if (formulation.immediateDanger) return true
  if (formulation.riskAssessment?.immediateDanger) return true
  return formulation.riskAssessment?.level === 'high'
}

const joinLines = (lines) => lines.filter(Boolean).join('\n')

/**
 * Nhãn tiếng Việt cho giá trị lifestyle.
 *
 * Chuỗi này đi thẳng vào prompt của AI (`IntakeService.formulateCase` nhét
 * `lifestyle` vào JSON.stringify) nên phải là tiếng Việt có nghĩa — gửi
 * token kỹ thuật (`good`, `weak`) là dữ liệu lâm sàng mờ.
 */
const LIFESTYLE_LABELS = {
  sleep: {
    good: 'Tốt (7-9 giờ mỗi đêm)',
    fair: 'Trung bình (5-7 giờ, hoặc không đều)',
    poor: 'Kém (dưới 5 giờ, hoặc mất ngủ)',
  },
  exercise: {
    regular: 'Thường xuyên (ba lần trở lên mỗi tuần)',
    occasional: 'Thỉnh thoảng (một đến hai lần mỗi tuần)',
    sedentary: 'Ít vận động (hầu như không)',
  },
  socialSupport: {
    strong: 'Mạnh (gia đình và bạn bè luôn sẵn sàng)',
    moderate: 'Trung bình (có người để chia sẻ, không thường xuyên)',
    weak: 'Yếu, hoặc rất ít (phần lớn thời gian là một mình)',
  },
}

/** Nhãn tiếng Việt cho cam kết thời gian. */
const TIME_COMMITMENT_LABELS = {
  weekly: 'Hằng tuần (45-50 phút mỗi buổi)',
  biweekly: 'Hai tuần một lần (phù hợp ngân sách hoặc thời gian hạn chế)',
  flexible: 'Linh hoạt (sắp xếp được theo lịch tham vấn viên)',
}

/**
 * Chuyển giá trị 0-100 của UI sang thang 0-5.
 *
 * `SuitabilityStep` lưu giá trị 0/33/66/100 (phần trăm), nhưng chuỗi gửi
 * đi lại là dữ liệu lâm sàng đọc bởi AI và lưu vào DB — nên phải ghi đúng
 * thang, không ghi "66/5".
 *
 * Ánh xạ là bảng tra cứu tường minh, không phải công thức: 33 → 2 và
 * 66 → 3 là quyết định lâm sàng (mức 4 trên thang 5 không dùng được), nên
 * nó phải được viết ra thay vì nằm ẩn trong phép chia.
 *
 * @param {number} value 0..100
 * @returns {number} 0..5
 */
const FIVE_POINT_SCALE = { 0: 0, 33: 2, 66: 3, 100: 5 }
function toFivePointScale(value) {
  return FIVE_POINT_SCALE[value] ?? 0
}

/**
 * Body for `POST /intake` (the `client_intakes` row the matcher reads).
 *
 * KHÔNG gửi `answers`/`phq9Score` — server tự chấm từ dữ liệu gửi lên, và
 * luồng mới không có bảng hỏi nào để client tự khai điểm.
 *
 * @param {ReturnType<typeof createInitialIntake>} data
 */
export function buildSubmitPayload(data) {
  const { lifestyle, goals, suitability } = data
  return {
    intakeText: data.intakeText.trim(),
    consent: data.consent === true,
    // Backend dùng `z.enum(...)` KHÔNG nullable — gửi `null` là 422. Giá trị
    // ngoài hợp đồng là lỗi lập trình, nên thay bằng giá trị hợp lệ thay
    // vì để lộ giá trị bịa.
    safetyAnswer: SAFETY_ANSWERS.includes(data.safetyAnswer) ? data.safetyAnswer : 'no',
    ageGroup: AGE_GROUPS.includes(data.ageGroup) ? data.ageGroup : 'adult',
    broadGoal: goals.broadGoal.trim() || null,
    operationalGoals: goals.operationalGoals?.join('\n') ?? null,
    lifestyle:
      joinLines([
        lifestyle.sleep && `Ngủ: ${LIFESTYLE_LABELS.sleep[lifestyle.sleep] ?? lifestyle.sleep}`,
        lifestyle.exercise &&
          `Vận động: ${LIFESTYLE_LABELS.exercise[lifestyle.exercise] ?? lifestyle.exercise}`,
        lifestyle.socialSupport &&
          `Hỗ trợ xã hội: ${
            LIFESTYLE_LABELS.socialSupport[lifestyle.socialSupport] ?? lifestyle.socialSupport
          }`,
      ]) || null,
    suitability: joinLines([
      `Động lực: ${toFivePointScale(suitability.motivation)}/5`,
      suitability.timeCommitment &&
        `Thời gian: ${TIME_COMMITMENT_LABELS[suitability.timeCommitment] ?? suitability.timeCommitment}`,
      `Hỗ trợ xã hội: ${toFivePointScale(suitability.socialSupport)}/5`,
    ]),
  }
}
