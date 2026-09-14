/**
 * TanStack Query hooks cho module Matching.
 *
 * Quy tắc:
 * - Component/page gọi hook, không gọi repository trực tiếp.
 * - Hook quản lý loading/error states.
 * - Navigation xử lý trong onSuccess/onError.
 */
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import { SEVERITY_LABELS } from '../domain/matching'
import { validateIntakeUseCase } from '../domain/validateIntakeUseCase'

import { matchingRepository } from './matchingRepository'

import { toast } from '@/app/providers/toastStore'

/**
 * Hook mutation cho việc submit intake.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   { intakeId: string, severityLevel: number, tags: string[], riskFlag: boolean },
 *   Error,
 *   {
 *     demographics: { gender: string, dateOfBirth: string, symptomDurationMonths: number },
 *     phq9Answers: Array<{ questionId: number, value: number }>,
 *     preferredGender?: string
 *   }
 * >}
 *
 * @example
 * const { mutate, isPending } = useSubmitIntakeMutation()
 *
 * mutate({
 *   demographics: { gender: 'female', dateOfBirth: '1995-06-15', symptomDurationMonths: 6 },
 *   phq9Answers: answers,
 *   preferredGender: 'any'
 * })
 */
export function useSubmitIntakeMutation() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: async (intakeData) => {
      // Validate trước khi submit
      // validateIntakeUseCase throw ZodError nếu invalid
      validateIntakeUseCase(intakeData)
      return matchingRepository.submitIntake(intakeData)
    },

    onSuccess: (result) => {
      // Store intakeResult vào sessionStorage để dùng ở recommendations page
      const patientData = {
        intakeResult: {
          severityLevel: result.severityLevel,
          tags: result.tags,
        },
        // demographics sẽ được truyền từ form state
      }
      sessionStorage.setItem('matching_intake_result', JSON.stringify(result))
      sessionStorage.setItem('matching_patient_data', JSON.stringify(patientData))

      // Warning nếu có risk flag
      if (result.riskFlag) {
        toast.warning(
          'Bạn có dấu hiệu của ý định tự hại. Vui lòng liên hệ đường dây hỗ trợ tâm lý: 1800-xxxx.',
        )
      }

      // Navigate đến trang recommendations
      navigate(`/match/recommendations?intakeId=${result.intakeId}`)
    },

    onError: (err) => {
      // Xử lý ZodError
      if (err.errors) {
        // ZodError có property `errors`
        const messages = err.errors.map((e) => e.message).join(', ')
        toast.error(`Validation: ${messages}`)
      } else {
        toast.error(err.message || 'Đã xảy ra lỗi khi gửi thông tin')
      }
    },
  })
}

/**
 * Hook query để lấy therapist recommendations.
 *
 * @param {string} intakeId - ID của intake
 * @param {Object} patientData - Thông tin bệnh nhân để tính matching
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   intakeId: string,
 *   matches: Array<{ therapist: Object, score: number, breakdown: Object }>
 * }, Error>}
 *
 * @example
 * const { data, isLoading, error } = useRecommendationsQuery(intakeId, patientData)
 */
export function useRecommendationsQuery(intakeId, patientData) {
  return useQuery({
    queryKey: ['matching', 'recommendations', intakeId],
    queryFn: () => matchingRepository.getRecommendations(intakeId, patientData),
    enabled: Boolean(intakeId) && Boolean(patientData),
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 2,
  })
}

/**
 * Hook để lấy intake result đã lưu trong sessionStorage.
 * Dùng ở TherapistRecommendationsPage để hiển thị severity info.
 *
 * @returns {{ intakeResult: Object | null, severityLabel: string | null }}
 */
export function useStoredIntakeResult() {
  const getStoredResult = () => {
    try {
      const stored = sessionStorage.getItem('matching_intake_result')
      if (!stored) return { intakeResult: null, severityLabel: null }
      const intakeResult = JSON.parse(stored)
      const severityLabel = SEVERITY_LABELS[intakeResult.severityLevel] || 'Không xác định'
      return { intakeResult, severityLabel }
    } catch {
      return { intakeResult: null, severityLabel: null }
    }
  }

  return getStoredResult()
}
