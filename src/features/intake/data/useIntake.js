import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Intake data hooks — đánh giá ban đầu của client (mô hình 5P).
 *
 * ## Vì sao không dùng `sessionStorage`
 *
 * Wizard `/client/intake` chỉ giữ trạng thái trong React state. Narrative và
 * bản nháp 5P là dữ liệu sức khoẻ nhạy cảm: chúng KHÔNG được ghi vào
 * `sessionStorage` (đọc được bằng JavaScript, tồn tại qua reload, dễ lọt qua
 * XSS). Nguồn chân lý duy nhất là dòng `client_intakes` trong database, đọc
 * lại qua `GET /intake`.
 *
 * ## Vì sao không gửi `answers`/`phq9Score`
 *
 * Luồng mới dùng narrative thay cho bảng hỏi PHQ-9. Client không tự khai
 * điểm nào cả — server tự chấm từ dữ liệu gửi lên.
 */

const INTAKE = 'intake'

/**
 * @typedef {'no'|'yes'|'unsure'} SafetyAnswer
 * @typedef {'adolescent'|'adult'|'older'} AgeGroup
 * @typedef {'low'|'moderate'|'high'|'unknown'} RiskLevel
 */

/**
 * @typedef {object} RiskAssessment
 * @property {RiskLevel} level
 * @property {string} rationale
 * @property {boolean} immediateDanger
 */

/**
 * @typedef {object} Formulation
 * @property {string[]} presentingProblems
 * @property {string[]} predisposingFactors
 * @property {string[]} precipitatingFactors
 * @property {string[]} perpetuatingFactors
 * @property {string[]} protectiveFactors
 * @property {string|null} cbtHypothesis
 * @property {RiskAssessment} riskAssessment
 * @property {string[]} suggestedSpecialties
 * @property {string[]} suggestedPopulations
 * @property {'minimal'|'mild'|'moderate'|'moderately-severe'|'severe'|null} severity
 * @property {string[]} missingInformation
 */

/**
 * @typedef {object} Intake
 * @property {string} [id]
 * @property {string|null} [intakeText]
 * @property {string|null} [broadGoal]
 * @property {string|null} [operationalGoals]
 * @property {string|null} [lifestyle]
 * @property {string|null} [suitability]
 * @property {string|null} [ageGroup]
 * @property {string|null} [completedAt]
 * @property {Formulation|null} [formulation]
 */

/** Khoá query cho intake của chính người đang đăng nhập. */
function intakeKey() {
  return [INTAKE, 'me']
}

/**
 * Đọc intake của chính mình.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{ intake: Intake | null }>}
 *
 * `intake` là `null` (không phải lỗi) khi client chưa làm đánh giá — FE dùng
 * để hiện CTA mời làm `/client/intake` thay vì màn hình trống.
 */
export function useMyIntake() {
  return useQuery({
    queryKey: intakeKey(),
    queryFn: () => apiFetch(`/${INTAKE}`),
    staleTime: 30_000,
  })
}

/**
 * Nộp kết quả đánh giá.
 *
 * Gửi narrative + consent + safetyAnswer + ageGroup + mục tiêu/nhịp sống.
 * KHÔNG gửi `answers` hay `phq9Score`.
 *
 * @param {{
 *   intakeText: string,
 *   consent: boolean,
 *   safetyAnswer: SafetyAnswer | string | null,
 *   ageGroup: AgeGroup | string | null,
 *   broadGoal?: string | null,
 *   operationalGoals?: string | null,
 *   lifestyle?: string | null,
 *   suitability?: string | null,
 * }} input
 * @returns {import('@tanstack/react-query').UseMutationResult<{ intake: Intake }>}
 */
export function useSubmitIntake() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input) =>
      apiFetch(`/${INTAKE}`, {
        method: 'POST',
        body: {
          intakeText: input.intakeText,
          consent: input.consent === true,
          // Backend dùng `z.enum(...)` KHÔNG nullable — `null` sẽ bị 422.
          safetyAnswer: input.safetyAnswer ?? 'no',
          ageGroup: input.ageGroup ?? 'adult',
          broadGoal: input.broadGoal ?? null,
          operationalGoals: input.operationalGoals ?? null,
          lifestyle: input.lifestyle ?? null,
          suitability: input.suitability ?? null,
        },
      }),
    onSuccess: (result) => {
      // Bản đánh giá thay đổi → hạng bác sĩ đều khác, và màn hình duyệt của
      // supervisor cần thấy bản mới.
      queryClient.setQueryData(intakeKey(), result)
      queryClient.invalidateQueries({ queryKey: ['counselors', 'ai-recommendations'] })
      queryClient.invalidateQueries({ queryKey: ['counselors'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'client'] })
    },
  })
}
