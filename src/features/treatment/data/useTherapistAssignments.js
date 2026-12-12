import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file useTherapistAssignments — danh sách **bài đã giao** cho tham vấn viên.
 *
 * ## Vì sao không dùng `useSubmissions`
 *
 * `useSubmissions` chỉ lấy bài **đã nộp/đã chấm** (`status=submitted,graded`) vì
 * nó phục vụ hộp thư chấm bài. Trang "Tài nguyên thực hành" phải hiện **toàn
 * bộ** bài đã giao — kể cả bài thân chủ chưa làm — để tham vấn viên theo dõi
 * tiến độ: bài nào còn treo, bài nào quá hạn, bài nào đang chờ chấm.
 *
 * ## Hợp đồng API
 *
 * `GET /api/v1/exercises` trả
 * `{ exercises, total, counts, page, limit, hasMore }`. BE tự giới hạn tham vấn
 * viên vào bệnh nhân đã được giám sát viên phân công (`counselorScopeId`), nên
 * FE **không** lọc lại theo người — lọc ở FE sẽ làm `total` lệch với dữ liệu
 * thật khi danh sách dài hơn 1 trang.
 *
 * `counts` là số bài theo **từng trạng thái trên toàn bộ danh sách**, dùng cho
 * số đếm trên bộ lọc (không phải chỉ trang đang xem).
 *
 * @param {{page?: number, limit?: number, status?: string, search?: string, enabled?: boolean}} [options]
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   exercises: object[], total: number, counts: Record<string, number>,
 *   page: number, limit: number, hasMore: boolean,
 * }>}
 */
export function useTherapistAssignments({
  page = 1,
  limit = 20,
  status,
  search,
  enabled = true,
} = {}) {
  const params = { page, limit }
  if (status) params.status = status
  if (search?.trim()) params.search = search.trim()

  return useQuery({
    queryKey: ['exercises', 'therapist-assignments', { page, limit, status, search: search?.trim() }],
    queryFn: () => apiFetch('exercises', { params }),
    staleTime: 30 * 1000,
    enabled,
    // Đổi trang / đổi bộ lọc không được nháy về trạng thái trống — giữ dữ liệu
    // trang trước trong lúc trang mới đang tải.
    placeholderData: keepPreviousData,
  })
}

/**
 * Đề bài đầy đủ + phiên bản bài nộp + tiêu chí chấm của **một** bài tập.
 *
 * Query key trùng `['exercise-work', id]` với `VersionedSubmissionReview` và
 * `LessonWorksheet` nên mở trang chấm bài không phát sinh request thứ hai.
 *
 * @param {string|undefined} exerciseId
 */
export function useAssignmentWork(exerciseId) {
  return useQuery({
    queryKey: ['exercise-work', exerciseId],
    queryFn: () => apiFetch(`exercises/${encodeURIComponent(exerciseId)}/work`),
    staleTime: 30 * 1000,
    enabled: Boolean(exerciseId),
  })
}
