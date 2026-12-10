import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'
import { getCurrentUser } from '@/data/mockAuth'
import { useAuthStore } from '@/stores/authStore'

/**
 * @file Counselors data hooks — đọc `GET /counselors` và `GET /counselors/:id`.
 *
 * BE đã map entity `CounselorProfile` sang shape công khai (`fullName`,
 * `avatar`, `experience`, `nextAvailable`) nên hook chỉ cần bọc envelope.
 */

const RESOURCE = 'counselors'

/**
 * Gợi ý tham vấn viên bằng AI cho client đang đăng nhập (`GET /counselors/match/ai`).
 *
 * Response: kết quả ghép (`counselors`, `status`...) kèm `recommendationRunId`
 * — id của lượt gợi ý này. Client gửi lại id đó khi tạo yêu cầu kết nối để
 * supervisor xem được đúng lịch sử gợi ý đã dẫn tới lựa chọn của họ.
 */
export function useAiCounselorRecommendations() {
  const userId = useAuthStore((state) => state.user?.id)
  return useQuery({
    queryKey: [RESOURCE, 'ai-recommendations', userId],
    queryFn: () => apiFetch(`${RESOURCE}/match/ai`),
    enabled: !!userId,
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

/** @returns {import('@tanstack/react-query').UseQueryResult<{counselors: object[]}>} */
export function useCounselors(filters) {
  return useQuery({
    queryKey: filters ? [RESOURCE, filters] : [RESOURCE],
    queryFn: () => apiFetch(RESOURCE, { params: filters }),
    staleTime: 60 * 1000,
  })
}

/**
 * Chi tiết 1 tham vấn viên.
 *
 * @param {string} id - user id của tham vấn viên (BE nhận cả `cp-*`)
 */
export function useCounselor(id) {
  return useQuery({
    queryKey: [RESOURCE, id],
    queryFn: () => apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`),
    enabled: !!id,
    staleTime: 60 * 1000,
  })
}

/**
 * Sửa hồ sơ tham vấn viên.
 *
 * BE nhận `userId` lẫn `cp-*` ở path param, nên truyền id của user đang đăng
 * nhập (`t-001`) là an toàn — không cần tra cứu `counselorProfileId`.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useUpdateCounselor() {
  const queryClient = useQueryClient()
  const setUser = useAuthStore((state) => state.setUser)
  return useMutation({
    // BE trả `{ counselor }` để khớp envelope của các route khác.
    mutationFn: (/** @type {{id: string, patch: object}} */ { id, patch }) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch }),
    onSuccess: (result) => {
      const counselor = result?.counselor
      queryClient.invalidateQueries({ queryKey: [RESOURCE] })
      if (counselor) {
        setUser({ ...useAuthStore.getState().user, ...counselor })
      }
    },
  })
}

/** Hồ sơ của chính tham vấn viên đang đăng nhập. */
export function useMyCounselorProfile() {
  const user = getCurrentUser()
  // `GET /counselors/:id` tra thang object counselor (khong co envelope),
  // nhung danh sach `GET /counselors` co `{ counselors: [...] }` — can
  // chuan hoa 2 dang de caller khong phai biet hook nao tra gi.
  const { data, isLoading, isError } = useCounselor(user?.role === 'therapist' ? user.id : null)
  // `data` co the la object counselor (GET :id) hoac wrapper {counselor}
  // (mutation) — defensive flatten.
  const counselor =
    data && typeof data === 'object' && 'counselor' in data && data.counselor
      ? data.counselor
      : data
  return { counselor, isLoading, isError }
}

/**
 * Xếp hạng tham vấn viên theo nhu cầu bệnh nhân.
 *
 * Thuật toán chấm điểm nằm ở BE (`modules/matching/domain/matcher.ts`) — FE
 * chỉ gửi nhu cầu lên và nhận về danh sách đã xếp hạng kèm `matchScore` +
 * `reasons`. `recommend=1` bật lý do bằng tiếng Việt có dấu.
 *
 * ## Vì sao staff PHẢI gửi `clientId`
 *
 * BE đọc hồ sơ đánh giá từ `client_intakes` theo `targetClientId`. Với role
 * `client`, đó là chính họ. Với staff (supervisor/admin/therapist), server
 * dùng `?clientId=` — nếu FE không gửi, server đọc intake của CHÍNH NHÂN VIÊN
 * (thường không có) → xếp hạng vô nghĩa. Vì vậy hook này phải nhận
 * `clientId` cho mọi lần gọi từ màn hình staff.
 *
 * ## Vì sao quyết định ghép dựa trên 5P
 *
 * Luồng ghép chuyển sang 5P: server tự đọc `formulation` (bản nháp 5P do AI
 * sinh từ câu chuyện) rồi chấm điểm theo đó.
 *
 * @param {{
 *   clientId?: string, crisis?: boolean, populations?: string[],
 *   specialtyNeeded?: string[], preferredFormat?: string,
 *   intakeText?: string, ageGroup?: string, limit?: number, recommend?: boolean,
 * }} needs
 */
export function useRankedCounselors(needs = {}, { enabled = true } = {}) {
  const {
    clientId,
    crisis,
    populations,
    specialtyNeeded,
    preferredFormat,
    intakeText,
    ageGroup,
    limit,
    recommend,
  } = needs

  return useQuery({
    queryKey: [RESOURCE, 'ranked', needs],
    queryFn: () =>
      apiFetch(`${RESOURCE}/match/ranked`, {
        params: {
          clientId,
          crisis,
          populations: populations?.length ? populations.join(',') : undefined,
          specialtyNeeded: specialtyNeeded?.length ? specialtyNeeded.join(',') : undefined,
          preferredFormat,
          intakeText,
          ageGroup,
          limit,
          recommend: recommend ? 1 : undefined,
        },
      }),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Danh sách tham vấn viên KHÔNG xếp hạng (fallback).
 *
 * Vì sao cần: `/counselors/match/ranked` có thể trả rỗng — hồ sơ client
 * chưa có đánh giá, không còn ai phù hợp (đã decline), hoặc hệ thống chưa
 * có dữ liệu bác sĩ. Trước đó trang render trống hoàn toàn → client không
 * có gì để chọn và hiểu nhầm là "không có tham vấn viên nào".
 *
 * Fallback lấy danh sách công khai `GET /counselors`. Không gán matchScore
 * giả — UI hiển thị kiểu "chưa xếp hạng" thay vì bịa điểm.
 */
export function useCounselorFallback({ enabled = true } = {}) {
  return useQuery({
    queryKey: [RESOURCE, 'fallback'],
    queryFn: () => apiFetch(RESOURCE),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}
