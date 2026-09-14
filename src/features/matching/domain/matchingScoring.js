/**
 * Thuật toán chấm điểm matching giữa bệnh nhân và therapist.
 *
 * Module này là PURE FUNCTION — không có side-effects, không gọi API.
 * Dùng cho cả mock (FE tính) và verify kết quả từ BE.
 *
 * Quy tắc: domain layer chỉ import từ 'zod', 'dayjs', hoặc 'lib/utils'.
 */

/**
 * Trọng số cho từng yếu tố matching.
 * Có thể điều chỉnh để thay đổi behavior của thuật toán.
 * @type {Readonly<{
 *   specialtyOverlap: number,
 *   experienceFit: number,
 *   ageCompat: number,
 *   genderPref: number,
 *   ratingNorm: number
 * }>}
 */
const WEIGHTS = Object.freeze({
  specialtyOverlap: 0.4, // 40% - Quan trọng nhất
  experienceFit: 0.25, // 25% - Kinh nghiệm với mức độ severity
  ageCompat: 0.15, // 15% - Tương thích nhóm tuổi
  genderPref: 0.1, // 10% - Ưu tiên giới tính
  ratingNorm: 0.1, // 10% - Điểm đánh giá
})

/**
 * Tính overlap giữa tags bệnh nhân và chuyên môn therapist.
 * @param {string[]} patientTags - Tags từ intake (severityLevel → tags)
 * @param {string[]} therapistSpecialty - Chuyên môn therapist
 * @returns {number} Điểm overlap (0-1)
 */
function calculateSpecialtyOverlap(patientTags, therapistSpecialty) {
  if (!patientTags.length) return 0.5 // Default nếu không có tags
  const overlap = patientTags.filter((tag) => therapistSpecialty.includes(tag)).length
  return overlap / Math.max(1, patientTags.length)
}

/**
 * Tính điểm phù hợp kinh nghiệm dựa trên severity level.
 * @param {1|2|3|4} severityLevel - Mức độ nghiêm trọng
 * @param {number} expYears - Số năm kinh nghiệm therapist
 * @returns {number} Điểm fit (0-1)
 */
function calculateExperienceFit(severityLevel, expYears) {
  // Severity 4 (Severe) → cần therapist có nhiều kinh nghiệm
  // Severity 1 (Minimal) → có thể là therapist mới
  const minExpBySeverity = {
    1: 0, // Minimal - không cần kinh nghiệm
    2: 1, // Mild - cần ít nhất 1 năm
    3: 3, // Moderate - cần ít nhất 3 năm
    4: 5, // Severe - cần ít nhất 5 năm
  }

  const minExp = minExpBySeverity[severityLevel] ?? 0
  if (expYears >= minExp + 3) return 1.0 // Nhiều hơn mong đợi
  if (expYears >= minExp) return 0.8 // Đủ kinh nghiệm
  if (expYears >= minExp - 1) return 0.5 // Gần đủ
  return 0.2 // Thiếu kinh nghiệm
}

/**
 * Tính điểm tương thích nhóm tuổi.
 * @param {number} patientAge - Tuổi bệnh nhân (tính từ dateOfBirth)
 * @param {string[]} servedAgeGroups - Nhóm tuổi therapist phục vụ
 * @returns {number} Điểm compatibility (0-1)
 */
function calculateAgeCompatibility(patientAge, servedAgeGroups) {
  /** @param {number} age @param {[string, string]} range @returns {boolean} */
  const inRange = (age, [min, max]) => {
    const minAge = min === '<18' ? 0 : parseInt(min)
    const maxAge = max === '45+' ? 150 : parseInt(max)
    return age >= minAge && age < maxAge
  }

  /** @type {Array<[string, string]>} */
  const ranges = [
    ['<18', '18'],
    ['18-30', '30'],
    ['30-45', '45'],
    ['45+', '200'],
  ]

  // Tìm nhóm tuổi của bệnh nhân
  const patientGroup = ranges.find(([, max]) => patientAge < parseInt(max))
  if (!patientGroup) return 0.5

  const patientGroupName = patientGroup[0]
  return servedAgeGroups.includes(patientGroupName) ? 1.0 : 0.3
}

/**
 * Tính điểm ưu tiên giới tính.
 * @param {'male'|'female'|'any'} preferredGender - Giới tính ưa thích của bệnh nhân
 * @param {'male'|'female'|'other'} therapistGender - Giới tính therapist
 * @returns {number} Điểm (0-1)
 */
function calculateGenderPreference(preferredGender, therapistGender) {
  if (preferredGender === 'any') return 1.0
  return preferredGender === therapistGender ? 1.0 : 0.0
}

/**
 * Chuẩn hóa rating về thang 0-1.
 * @param {number} rating - Rating 1-5
 * @returns {number} Điểm chuẩn hóa (0-1)
 */
function normalizeRating(rating) {
  // Giả định: rating 3.0 là trung bình (0 điểm), 5.0 là tốt nhất (1 điểm)
  const normalized = (rating - 3.0) / 2.0
  return Math.max(0, Math.min(1, normalized))
}

/**
 * Clamp giá trị trong khoảng [min, max].
 * @template T
 * @param {T} value
 * @param {number} min
 * @param {number} max
 * @returns {T}
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

/**
 * Tính tuổi từ dateOfBirth.
 * @param {string} dateOfBirth - ISO date string
 * @returns {number} Tuổi
 */
function calculateAge(dateOfBirth) {
  const birth = new Date(dateOfBirth)
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--
  }
  return age
}

/**
 * Tính điểm matching giữa bệnh nhân và 1 therapist.
 *
 * @param {{
 *   severityLevel: 1|2|3|4,
 *   tags: string[],
 *   age: number,
 *   preferredGender: 'male'|'female'|'any'
 * }} patient - Thông tin bệnh nhân đã được xử lý
 * @param {{
 *   id: string,
 *   fullName: string,
 *   specialty: string[],
 *   expYears: number,
 *   rating: number,
 *   servedAgeGroups: string[],
 *   gender: 'male'|'female'|'other'
 * }} therapist - Thông tin therapist
 * @returns {{ score: number, breakdown: {
 *   specialtyOverlap: number,
 *   experienceFit: number,
 *   ageCompat: number,
 *   genderPref: number,
 *   ratingNorm: number
 * }}}
 *
 * @example
 * const result = scoreTherapist(
 *   { severityLevel: 3, tags: ['depression', 'anxiety'], age: 28, preferredGender: 'any' },
 *   { id: 't1', fullName: 'ThS. Nguyễn Thảo Vy', specialty: ['depression', 'anxiety'], expYears: 6, rating: 4.8, servedAgeGroups: ['18-30', '30-45'], gender: 'female' }
 * )
 * // result.score ≈ 85
 */
export function scoreTherapist(patient, therapist) {
  const specialtyOverlap = calculateSpecialtyOverlap(patient.tags, therapist.specialty)
  const experienceFit = calculateExperienceFit(patient.severityLevel, therapist.expYears)
  const ageCompat = calculateAgeCompatibility(patient.age, therapist.servedAgeGroups)
  const genderPref = calculateGenderPreference(patient.preferredGender, therapist.gender)
  const ratingNorm = normalizeRating(therapist.rating)

  // Tính tổng điểm có trọng số
  const weightedSum =
    WEIGHTS.specialtyOverlap * specialtyOverlap +
    WEIGHTS.experienceFit * experienceFit +
    WEIGHTS.ageCompat * ageCompat +
    WEIGHTS.genderPref * genderPref +
    WEIGHTS.ratingNorm * ratingNorm

  // Nhân 100 và làm tròn thành số nguyên
  const score = Math.round(weightedSum * 100)

  return {
    score: clamp(score, 0, 100),
    breakdown: {
      specialtyOverlap: Math.round(specialtyOverlap * 100) / 100,
      experienceFit: Math.round(experienceFit * 100) / 100,
      ageCompat: Math.round(ageCompat * 100) / 100,
      genderPref: Math.round(genderPref * 100) / 100,
      ratingNorm: Math.round(ratingNorm * 100) / 100,
    },
  }
}

/**
 * Sắp xếp danh sách therapists theo điểm matching giảm dần.
 * @param {any[]} matches - Mảng TherapistMatch
 * @returns {any[]} Mảng đã sắp xếp
 */
export function sortByScore(matches) {
  return [...matches].sort((a, b) => b.score - a.score)
}

/**
 * Xử lý raw patient data thành format cho scoring.
 * @param {{
 *   dateOfBirth: string,
 *   symptomDurationMonths: number,
 *   preferredGender?: 'male'|'female'|'any'
 * }} demographics
 * @param {{ severityLevel: 1|2|3|4, tags: string[] }} intakeResult
 * @returns {{
 *   severityLevel: 1|2|3|4,
 *   tags: string[],
 *   age: number,
 *   preferredGender: 'male'|'female'|'any'
 * }}
 */
export function preparePatientForScoring(demographics, intakeResult) {
  return {
    severityLevel: intakeResult.severityLevel,
    tags: intakeResult.tags,
    age: calculateAge(demographics.dateOfBirth),
    preferredGender: demographics.preferredGender ?? 'any',
  }
}
