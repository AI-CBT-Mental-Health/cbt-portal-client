import { useQuery, useQueries } from '@tanstack/react-query'

import { fromCurriculumApi } from './useMyCurricula'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Curricula data hooks — đọc `GET /curricula` và `GET /curricula/:id`.
 *
 * BE lưu `agenda` dạng chuỗi trong cột `simple-json`, còn
 * `CourseEditorModal` cần `{ item, minutes }` — `fromCurriculumApi` ép 2 chiều
 * nên các component không phải biết về khác biệt lưu trữ.
 */

const RESOURCE = 'curricula'

/**
 * Danh sách curriculum lâm sàng.
 *
 * @param {object} [options]
 * @param {'global'|'personal'} [options.scope] - lọc theo kho.
 *   - `global` — kho chung do admin soạn (trang quản lý thư viện admin).
 *   - `personal` — kho riêng của bác sĩ.
 *   - không truyền — tất cả curriculum lâm sàng (kho chung + kho riêng).
 *
 * Chương trình giảng dạy landing (marketing, `is_listing=1`) không bao giờ nằm trong kết quả
 * — BE đã lọc sẵn.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{curricula: object[]}>}
 */
export function useCurricula({ scope, page = 1, limit = 50 } = {}) {
  return useQuery({
    queryKey: [RESOURCE, scope ?? 'all', { page, limit }],
    queryFn: async () => {
      const params = { page, limit, ...(scope ? { scope } : {}) }
      const data = await apiFetch(RESOURCE, { params })
      return { ...data, curricula: (data?.curricula || []).map(fromCurriculumApi) }
    },
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Chi tiết giáo trình + danh sách bệnh nhân đang học.
 *
 * BE trả `{ curriculum, enrollments }` — hook chỉ lấy `curriculum` ra để
 * call site cũ (`useCurriculum(id).data`) không phải đổi.
 *
 * @param {string} id
 */
export function useCurriculum(id) {
  const query = useQuery({
    queryKey: [RESOURCE, id],
    queryFn: () => apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
  return {
    ...query,
    data: fromCurriculumApi(query.data?.curriculum),
    enrollments: query.data?.enrollments || [],
  }
}

/**
 * Giáo trình theo danh sách id.
 *
 * Mỗi id là 1 request `GET /curricula/:id` chạy song song. `useQueries` giữ
 * cache riêng cho từng id nên thêm/xoá 1 id không refetch lại cả danh sách.
 *
 * @param {string[]} ids
 */
export function useCurriculaByIds(ids) {
  const wanted = ids || []
  return useQueries({
    queries: wanted.map((id) => ({
      queryKey: [RESOURCE, id],
      queryFn: () => apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`),
      staleTime: 5 * 60 * 1000,
    })),
    combine: (results) => ({
      data: results.map((r) => fromCurriculumApi(r.data?.curriculum)).filter(Boolean),
      isLoading: results.some((r) => r.isLoading),
      isError: results.some((r) => r.isError),
    }),
  })
}
