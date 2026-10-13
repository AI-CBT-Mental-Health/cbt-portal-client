import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Mutation hooks cho "Khóa học của tôi".
 *
 * Trước đây đây là localStorage overlay (`mockMyCourses.js` + `myCoursesStore`).
 * Nay mọi thao tác clone / publish / sửa / xoá đi qua API thật:
 *  - clone curriculum mẫu → `POST /curricula/templates/:templateId/clone`
 *  - publish từ Builder → `POST /curricula`
 *  - sửa → `PATCH /curricula/:id`
 *  - xoá → `DELETE /curricula/:id` (soft delete)
 *
 * Danh sách lấy từ `GET /curricula?mine=true` — BE lọc theo
 * `authorCounselorId = req.user.id`.
 */

const RESOURCE = 'curricula'
const LIST_KEY = [RESOURCE]
const MINE_KEY = [RESOURCE, 'mine']

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{curricula: object[]}>}
 */
export function useMyCurricula() {
  return useQuery({
    queryKey: MINE_KEY,
    queryFn: async () => {
      const data = await apiFetch(RESOURCE, { params: { mine: 'true' } })
      return { ...data, curricula: (data?.curricula || []).map(fromCurriculumApi) }
    },
    staleTime: 5 * 60 * 1000,
  })
}

/** Tạo curriculum mới từ Builder. */
export function useCreateCurriculum() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {object} */ curriculum) =>
      apiFetch(RESOURCE, { method: 'POST', body: toCurriculumApiBody(curriculum) }),
    onSuccess: () => invalidateCurricula(queryClient),
  })
}

/**
 * Sửa curriculum của mình.
 *
 * Gửi kèm `sessions` để thay thế toàn bộ danh sách buổi (BE xoá session cũ rồi
 * ghi lại). Trường không đổi thì không gửi — Zod ở BE dùng `.optional()` nên
 * chỉ field có mặt mới được ghi.
 */
export function useUpdateCurriculum() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{id: string, patch: object}} */ { id, patch }) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: toCurriculumApiBody(patch),
      }),
    onSuccess: () => invalidateCurricula(queryClient),
  })
}

/** Xoá khóa học của tôi (BE xoá mềm). */
export function useDeleteCurriculum() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {string} */ id) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: () => invalidateCurricula(queryClient),
  })
}

/**
 * Clone curriculum từ thư viện mẫu về khoá của mình.
 *
 * Không có endpoint "clone curriculum" riêng — BE chỉ có route riêng cho
 * template (`/curricula/templates/:id/clone`). Curriculum trong thư viện
 * được nhân bản bằng cách tạo bản sao từ dữ liệu đã tải về, kèm
 * `templateId` để lưu vết nguồn.
 *
 * @param {object} source - curriculum nguồn từ `GET /curricula`
 */
export function useCloneCurriculum() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {object} */ source) =>
      apiFetch(RESOURCE, {
        method: 'POST',
        body: toCurriculumApiBody({
          ...source,
          title: `${source.title} (bản của tôi)`,
        }),
      }),
    onSuccess: () => invalidateCurricula(queryClient),
  })
}

/** @param {import('@tanstack/react-query').QueryClient} queryClient */
function invalidateCurricula(queryClient) {
  queryClient.invalidateQueries({ queryKey: LIST_KEY })
  queryClient.invalidateQueries({ queryKey: MINE_KEY })
}

/**
 * BE lưu `agenda` dạng mảng string trong cột `simple-json`; UI dùng dạng
 * `{ item, minutes }`. Vì vậy phải nén 1 chiều khi gửi.
 */
function toAgendaStrings(agenda) {
  if (!Array.isArray(agenda)) return []
  return agenda.map((a) => (typeof a === 'string' ? a : (a?.item ?? ''))).filter(Boolean)
}

/**
 * Chuyển curriculum ở dạng UI sang body của BE (`createSchema` / `updateSchema`).
 *
 * @param {object} curriculum
 * @returns {object}
 */
export function toCurriculumApiBody(curriculum) {
  const sessions = (curriculum.sessions || []).map((s, index) => {
    const number = s.number ?? index + 1
    return {
      number,
      // BE bắt buộc `title` kh��ng rỗng — buổi chưa đặt tên lấy tên mặc định
      // để lưu được cả draft thay vì trả 422 làm mất toàn bộ.
      title: s.title?.trim() || `Buổi ${number}`,
      durationMin: s.durationMin ?? curriculum.sessionDurationMin ?? 50,
      objectives: s.objectives || [],
      agenda: toAgendaStrings(s.agenda),
    }
  })

  return {
    title: curriculum.title,
    shortTitle: curriculum.shortTitle ?? curriculum.title ?? null,
    summary: curriculum.summary || null,
    targetSpecialty: curriculum.targetSpecialty || [],
    minSeverity: curriculum.minSeverity || 'mild',
    maxSeverity: curriculum.maxSeverity || 'severe',
    populationSuitability: curriculum.populationSuitability || [],
    sessionDurationMin: curriculum.sessionDurationMin ?? 50,
    format: curriculum.format || 'video',
    techniques: curriculum.techniques || [],
    source: curriculum.source ?? null,
    sessions,
  }
}

/**
 * Ngược lại: curriculum từ BE về dạng UI.
 *
 * BE lưu `agenda` là chuỗi; UI cần `{ item, minutes }` để `SessionEditor` và
 * `CourseEditorModal` render được. Buổi chưa có agenda thì lấy tạm danh sách
 * rỗng thay vì giữ chuỗi — nếu không sẽ vỡ `a.item` ở component.
 *
 * @param {object} curriculum
 * @returns {object} curriculum mới, không mutate input
 */
export function fromCurriculumApi(curriculum) {
  if (!curriculum) return null
  return {
    ...curriculum,
    sessions: (curriculum.sessions || []).map((s) => ({
      ...s,
      description: s.description || '',
      objectives: Array.isArray(s.objectives) ? s.objectives : [],
      agenda: (Array.isArray(s.agenda) ? s.agenda : []).map((a) =>
        typeof a === 'string' ? { item: a, minutes: 0 } : { minutes: 0, ...a },
      ),
    })),
  }
}
