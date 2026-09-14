/**
 * Repository cho module Matching.
 *
 * Toggle mock mode bằng env VITE_USE_MOCK (default: true).
 * Khi BE thật sẵn sàng, chỉ cần set VITE_USE_MOCK=false.
 */
import { SEVERITY_TAGS } from '../domain/matching'
import { scoreTherapist, preparePatientForScoring } from '../domain/matchingScoring'

import { httpClient } from '@/core/http/httpClient'

// ============================================================================
// Mock Data - Seed therapists trong repository
// ============================================================================

/**
 * Mock therapists data.
 * @type {Array<{
 *   id: string,
 *   fullName: string,
 *   specialty: string[],
 *   expYears: number,
 *   rating: number,
 *   servedAgeGroups: string[],
 *   gender: 'male'|'female'|'other',
 *   bio?: string,
 *   avatarUrl?: string
 * }>}
 */
const MOCK_THERAPISTS = [
  {
    id: 't1',
    fullName: 'ThS. Nguyễn Thảo Vy',
    specialty: ['depression', 'anxiety', 'mild-depression'],
    expYears: 6,
    rating: 4.8,
    servedAgeGroups: ['18-30', '30-45'],
    gender: 'female',
    bio: 'Chuyên gia tâm lý lâm sàng với 6 năm kinh nghiệm trong lĩnh vực trầm cảm và rối loạn lo âu.',
    avatarUrl:
      'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&h=150&fit=crop&crop=face',
  },
  {
    id: 't2',
    fullName: 'ThS. Trần Minh Khoa',
    specialty: ['stress', 'family', 'trauma'],
    expYears: 4,
    rating: 4.6,
    servedAgeGroups: ['30-45', '45+'],
    gender: 'male',
    bio: 'Chuyên gia về stress công việc và các vấn đề gia đình, 4 năm kinh nghiệm tư vấn.',
    avatarUrl:
      'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=150&h=150&fit=crop&crop=face',
  },
  {
    id: 't3',
    fullName: 'CN. Lê Bảo Ngọc',
    specialty: ['teen', 'anxiety', 'self-care'],
    expYears: 3,
    rating: 4.9,
    servedAgeGroups: ['<18', '18-30'],
    gender: 'female',
    bio: 'Chuyên hỗ trợ thanh thiếu niên và người trẻ trong các vấn đề lo âu và phát triển bản thân.',
    avatarUrl:
      'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=150&h=150&fit=crop&crop=face',
  },
  {
    id: 't4',
    fullName: 'ThS. Phạm Anh Tuấn',
    specialty: ['depression', 'trauma', 'crisis'],
    expYears: 8,
    rating: 4.7,
    servedAgeGroups: ['18-30', '30-45', '45+'],
    gender: 'male',
    bio: 'Chuyên gia cao cấp về trầm cảm nặng và chấn thương tâm lý, 8 năm kinh nghiệm lâm sàng.',
    avatarUrl:
      'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=150&h=150&fit=crop&crop=face',
  },
]

// ============================================================================
// Mock Functions
// ============================================================================

/**
 * Tạo intake ID giả.
 * @returns {string}
 */
function generateMockIntakeId() {
  return `intake_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

/**
 * Tính PHQ-9 score và severity level từ raw answers.
 * @param {Array<{questionId: number, value: number}>} answers
 * @returns {{ score: number, severityLevel: 1|2|3|4, riskFlag: boolean }}
 */
function calculatePhq9Score(answers) {
  // PHQ-9 total score = sum of 9 answers (0-27)
  const totalScore = answers.reduce((sum, a) => sum + a.value, 0)

  // Question 9 (suicidal ideation) determines risk flag
  const q9 = answers.find((a) => a.questionId === 9)
  const riskFlag = q9 ? q9.value > 0 : false

  // Severity levels based on PHQ-9 scoring
  // 0-4: Minimal, 5-9: Mild, 10-14: Moderate, 15-21: Moderately Severe, 22-27: Severe
  let severityLevel
  if (totalScore <= 4) severityLevel = 1
  else if (totalScore <= 9) severityLevel = 2
  else if (totalScore <= 14) severityLevel = 3
  else severityLevel = 4

  return { score: totalScore, severityLevel, riskFlag }
}

/**
 * Mock submitIntake - giả lập BE response.
 * @param {Object} intake
 * @returns {Promise<{ intakeId: string, severityLevel: number, tags: string[], riskFlag: boolean }>}
 */
async function mockSubmitIntake(intake) {
  // Simulate network delay (300-800ms)
  await new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 500))

  const { severityLevel, riskFlag } = calculatePhq9Score(intake.phq9Answers)

  // Generate tags based on severity and demographics
  const baseTags = SEVERITY_TAGS[severityLevel]

  // Add gender-related tag if applicable
  if (intake.demographics?.gender) {
    // Tags are already generated from SEVERITY_TAGS
  }

  return {
    intakeId: generateMockIntakeId(),
    severityLevel,
    tags: baseTags,
    riskFlag,
  }
}

/**
 * Mock getRecommendations - giả lập BE response với matching scores.
 * @param {string} intakeId
 * @param {Object} patientData - Chứa demographics và intakeResult
 * @returns {Promise<{ intakeId: string, matches: Array }>}
 */
async function mockGetRecommendations(intakeId, patientData) {
  // Simulate network delay (500-1200ms)
  await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 700))

  const { demographics, intakeResult } = patientData

  // Prepare patient data for scoring
  const patientForScoring = preparePatientForScoring(demographics, intakeResult)

  // Score each therapist
  const scoredMatches = MOCK_THERAPISTS.map((therapist) => {
    const { score, breakdown } = scoreTherapist(patientForScoring, therapist)
    return {
      therapist,
      score,
      breakdown,
    }
  })

  // Sort by score descending
  scoredMatches.sort((a, b) => b.score - a.score)

  return {
    intakeId,
    matches: scoredMatches,
  }
}

// ============================================================================
// Repository Export
// ============================================================================

/**
 * Toggle mock mode (default: true khi VITE_USE_MOCK !== 'false')
 * @type {boolean}
 */
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

export const matchingRepository = {
  /**
   * Submit intake data và nhận kết quả severity + tags.
   *
   * @param {{
   *   demographics: { gender: string, dateOfBirth: string, symptomDurationMonths: number },
   *   phq9Answers: Array<{ questionId: number, value: number }>,
   *   preferredGender?: string
   * }} intake - Intake data từ form
   * @returns {Promise<{ intakeId: string, severityLevel: number, tags: string[], riskFlag: boolean }>}
   *
   * @example
   * const result = await matchingRepository.submitIntake({
   *   demographics: { gender: 'female', dateOfBirth: '1995-06-15', symptomDurationMonths: 6 },
   *   phq9Answers: [
   *     { questionId: 1, value: 2 },
   *     // ... 8 more answers
   *   ],
   *   preferredGender: 'any'
   * })
   */
  submitIntake: (intake) => {
    if (USE_MOCK) {
      return mockSubmitIntake(intake)
    }
    return httpClient.post('/matching/intake', intake).then((r) => r.data)
  },

  /**
   * Lấy danh sách therapist được gợi ý dựa trên intake đã submit.
   *
   * @param {string} intakeId - ID của intake đã submit
   * @param {{
   *   demographics: { gender: string, dateOfBirth: string, symptomDurationMonths: number },
   *   intakeResult: { severityLevel: number, tags: string[] }
   * }} patientData - Thông tin bệnh nhân để tính matching
   * @returns {Promise<{ intakeId: string, matches: Array<{ therapist: Object, score: number, breakdown: Object }> }>}
   *
   * @example
   * const result = await matchingRepository.getRecommendations('intake_xxx', {
   *   demographics: { gender: 'female', dateOfBirth: '1995-06-15', symptomDurationMonths: 6 },
   *   intakeResult: { severityLevel: 3, tags: ['depression', 'anxiety'] }
   * })
   */
  getRecommendations: (intakeId, patientData) => {
    if (USE_MOCK) {
      return mockGetRecommendations(intakeId, patientData)
    }
    return httpClient.get(`/matching/recommendations?intakeId=${intakeId}`).then((r) => r.data)
  },
}
