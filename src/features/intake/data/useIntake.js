import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Intake data hooks — đánh giá ban đầu của client.
 *
 * ## Vì sao không dùng `sessionStorage`
 *
 * Wizard `/client/intake` trước đây chỉ ghi kết quả vào `sessionStorage`, dẫn
 * tới 3 hệ quả:
 *  1. Đóng tab là mất hoàn toàn — client phải làm lại 9 câu PHQ-9.
 *  2. Matcher chạy server-side không đọc được, nên FE phải nhét điểm vào query
 *     string (`?phq9Score=17`) — tức là **tin client tự khai điểm của mình**.
 *  3. Supervisor không có căn cứ để duyệt bác sĩ, dù nghiệp vụ yêu cầu duyệt
 *     DỰA TRÊN bài đánh giá.
 *
 * Nay `POST /intake` ghi vào bảng `client_intakes` (một client = một dòng,
 * upsert). Server luôn CHẤM LẠI điểm từ `answers` — không tin `phq9Score` mà
 * client gửi lên.
 *
 * `sessionStorage` vẫn được giữ trong `ClientIntakePage` làm cache hiển thị
 * ngay sau khi submit, nhưng không còn là nguồn chân lý: reload trang thì
 * `/intake` trả lại dữ liệu từ DB.
 */

const INTAKE = 'intake'

/** Khoá query cho intake của chính người đang đăng nhập. */
function intakeKey() {
  return [INTAKE, 'me']
}

/**
 * Đọc intake của chính mình.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   intake: {
 *     id: string,
 *     phq9Score: number,
 *     phq9Severity: string,
 *     phq9Crisis: boolean,
 *     gad7Score: number | null,
 *     intakeText: string | null,
 *     broadGoal: string | null,
 *     operationalGoals: string | null,
 *     lifestyle: string | null,
 *     suitability: string | null,
 *     ageGroup: string | null,
 *     completedAt: string | null,
 *   } | null,
 * }>}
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
 * Gửi `answers` (từng câu q1..q9) chứ không gửi điểm — server chấm lại, nên
 * client không thể tự khai điểm thấp để né đánh giá.
 *
 * @param {{
 *   answers: Record<string, number>,
 *   intakeText?: string,
 *   broadGoal?: string,
 *   operationalGoals?: string,
 *   lifestyle?: string,
 *   suitability?: string,
 *   ageGroup?: string,
 * }} input
 * @returns {import('@tanstack/react-query').UseMutationResult<{ intake: object }>}
 */
export function useSubmitIntake() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input) =>
      apiFetch(`/${INTAKE}`, {
        method: 'POST',
        body: {
          answers: input.answers,
          intakeText: input.intakeText ?? null,
          broadGoal: input.broadGoal ?? null,
          operationalGoals: input.operationalGoals ?? null,
          lifestyle: input.lifestyle ?? null,
          suitability: input.suitability ?? null,
          ageGroup: input.ageGroup ?? null,
        },
      }),
    onSuccess: () => {
      // Hội thoại điểm đánh giá thay đổi → hạng bác sĩ đều khác, và màn hình
      // duyệt của supervisor cần thấy bản mới.
      queryClient.invalidateQueries({ queryKey: intakeKey() })
      queryClient.removeQueries({
        queryKey: ['counselors', 'ai-recommendations'],
        type: 'inactive',
      })
      queryClient.invalidateQueries({ queryKey: ['counselors'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'client'] })
    },
  })
}
