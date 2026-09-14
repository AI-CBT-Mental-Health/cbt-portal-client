/**
 * Domain entity & typedefs cho module Matching.
 *
 * Quy tắc: domain layer KHÔNG gọi http/axios, KHÔNG import React.
 * Chỉ typedef thuần + helpers không side-effects.
 */

/**
 * @typedef {Object} Demographics
 * @property {'male'|'female'|'other'} gender - Giới tính bệnh nhân
 * @property {string} dateOfBirth - Ngày sinh (ISO date string, ví dụ: "1995-06-15")
 * @property {number} symptomDurationMonths - Thời gian xuất hiện triệu chứng (tháng)
 */

/**
 * @typedef {Object} Phq9Answer
 * @property {number} questionId - ID câu hỏi (1-9)
 * @property {0|1|2|3} value - Giá trị: 0=Không, 1=Vài ngày, 2=Hơn nửa, 3=Hầu như mỗi ngày
 */

/**
 * @typedef {Object} Intake
 * @property {string} [id] - ID intake (sau khi submit)
 * @property {string} userId - ID user đang làm intake
 * @property {Demographics} demographics - Thông tin nhân khẩu học
 * @property {Phq9Answer[]} phq9Answers - 9 câu trả lời PHQ-9
 * @property {string} [preferredGender] - Giới tính therapist ưa thích ('male'|'female'|'any')
 */

/**
 * @typedef {Object} IntakeResult
 * @property {string} intakeId - ID của intake đã submit
 * @property {1|2|3|4} severityLevel - Mức độ: 1=None/Minimal, 2=Mild, 3=Moderate, 4=Severe
 * @property {string[]} tags - Tags chuyên môn phù hợp (ví dụ: ['depression', 'anxiety'])
 * @property {boolean} riskFlag - Cờ cảnh báo nguy hiểm (câu 9 PHQ-9 > 0)
 */

/**
 * @typedef {Object} TherapistProfile
 * @property {string} id - ID therapist
 * @property {string} fullName - Họ tên đầy đủ
 * @property {string[]} specialty - Chuyên môn (tags)
 * @property {number} expYears - Số năm kinh nghiệm
 * @property {number} rating - Điểm đánh giá (1-5)
 * @property {string[]} servedAgeGroups - Nhóm tuổi phục vụ (['<18','18-30','30-45','45+'])
 * @property {'male'|'female'|'other'} gender - Giới tính
 * @property {string} [bio] - Tiểu sử (optional)
 * @property {string} [avatarUrl] - URL avatar (optional)
 */

/**
 * @typedef {Object} MatchingFactors
 * @property {number} specialtyOverlap - Điểm chuyên môn (0-1)
 * @property {number} experienceFit - Điểm phù hợp kinh nghiệm (0-1)
 * @property {number} ageCompat - Điểm tương thích độ tuổi (0-1)
 * @property {number} genderPref - Điểm ưu tiên giới tính (0-1)
 * @property {number} ratingNorm - Điểm đánh giá chuẩn hóa (0-1)
 */

/**
 * @typedef {Object} TherapistMatch
 * @property {TherapistProfile} therapist - Thông tin therapist
 * @property {number} score - Điểm matching tổng (0-100)
 * @property {MatchingFactors} breakdown - Chi tiết từng yếu tố
 */

/**
 * @typedef {Object} RecommendationsResult
 * @property {string} intakeId - ID intake đã dùng để matching
 * @property {TherapistMatch[]} matches - Danh sách therapist được gợi ý (đã sort giảm theo score)
 */

/**
 * Mapping severityLevel sang tags mặc định (dùng khi BE không trả tags).
 * @type {Record<1|2|3|4, string[]>}
 */
export const SEVERITY_TAGS = Object.freeze({
  1: ['stress', 'self-care'],
  2: ['anxiety', 'mild-depression'],
  3: ['depression', 'anxiety', 'stress'],
  4: ['depression', 'crisis', 'trauma'],
})

/**
 * Mức độ severity labels.
 * @type {Record<1|2|3|4, string>}
 */
export const SEVERITY_LABELS = Object.freeze({
  1: 'Không/Tối thiểu',
  2: 'Nhẹ',
  3: 'Trung bình',
  4: 'Nặng',
})

/**
 * PHQ-9 questions (tiếng Việt).
 * @type {Array<{id: number, question: string}>}
 */
export const PHQ9_QUESTIONS = Object.freeze([
  { id: 1, question: 'Ít quan tâm hoặc không có hứng thú với việc gì' },
  { id: 2, question: 'Cảm thấy buồn bực, chán nản, hoặc tuyệt vọng' },
  { id: 3, question: 'Khó ngủ, ngủ không ngon giấc, hoặc ngủ quá nhiều' },
  { id: 4, question: 'Cảm thấy mệt mỏi, thiếu năng lượng' },
  { id: 5, question: 'Chán ăn hoặc ăn quá nhiều' },
  { id: 6, question: 'Cảm thấy tệ về bản thân — thất vọng hoặc làm lỗi bản thân' },
  { id: 7, question: 'Khó tập trung vào việc gì, như đọc báo hay xem TV' },
  { id: 8, question: 'Người khác nhận xét bạn chậm chạp hoặc bồn chồn (hoặc ngược lại)' },
  { id: 9, question: 'Có ý nghĩ muốn tự hại hoặc nghĩ rằng sẽ tốt hơn nếu mình chết' },
])
