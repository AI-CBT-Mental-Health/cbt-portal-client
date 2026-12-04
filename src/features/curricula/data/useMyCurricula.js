import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { CBT_CURRICULUM_TEMPLATES } from './cbtReferenceCatalog'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Mutation hooks cho "Chương trình giảng dạy của tôi".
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
const GLOBAL_KEY = [RESOURCE, 'global']

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{curricula: object[]}>}
 */
export function useMyCurricula(page = 1, filters = {}) {
  return useQuery({
    queryKey: [...MINE_KEY, { page, ...filters }],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE, {
        params: { mine: 'true', scope: 'personal', page, ...filters },
      })
      return { ...data, curricula: (data?.curricula || []).map(fromCurriculumApi) }
    },
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Kho chung — curriculum `scope='global'` do admin soạn, bác sĩ chỉ đọc +
 * sao chép về kho riêng.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{curricula: object[]}>}
 */
export function useGlobalCurricula() {
  return {
    data: { curricula: CBT_CURRICULUM_TEMPLATES, total: CBT_CURRICULUM_TEMPLATES.length },
    isLoading: false,
    isError: false,
  }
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

/** Xoá chương trình giảng dạy của tôi (BE xoá mềm). */
export function useDeleteCurriculum() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {string} */ id) =>
      apiFetch(`${RESOURCE}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: () => invalidateCurricula(queryClient),
  })
}

/**
 * Clone curriculum từ kho chung về khoá của tôi.
 *
 * Gọi endpoint chuyên biệt `POST /curricula/templates/:id/clone` — server copy
 * cả curriculum lẫn sessions sang kho riêng (`scope='personal'`) và ghi
 * `templateId` để lưu vết nguồn.
 *
 * Trước đây hook này giả lập clone bằng `POST /` + đổi title → mất `templateId`
 * và mất toàn bộ sessions.
 *
 * @param {object} source - curriculum nguồn từ `GET /curricula` hoặc
 *   `GET /curricula/templates`
 */
export function useCloneCurriculum() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {object} */ source) => {
      const template = CBT_CURRICULUM_TEMPLATES.find((item) => item.id === source.id)
      return template
        ? apiFetch(RESOURCE, { method: 'POST', body: toCurriculumApiBody(template) })
        : apiFetch(`${RESOURCE}/templates/${encodeURIComponent(source.id)}/clone`, {
            method: 'POST',
          })
    },
    onSuccess: () => invalidateCurricula(queryClient),
  })
}

/** @param {import('@tanstack/react-query').QueryClient} queryClient */
function invalidateCurricula(queryClient) {
  queryClient.invalidateQueries({ queryKey: ['learning'] })
  queryClient.invalidateQueries({ queryKey: LIST_KEY })
  queryClient.invalidateQueries({ queryKey: MINE_KEY })
  queryClient.invalidateQueries({ queryKey: GLOBAL_KEY })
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
 * Item của `FileUpload` (`{ id, name, url, publicId, mime, size, width, height }`)
 * → shape `materialSchema` của BE. Bỏ field chỉ dùng cho UI.
 */
function toMaterialsBody(materials) {
  if (!Array.isArray(materials)) return []
  return materials
    .filter((m) => m?.url && m?.name)
    .map((m) => ({
      url: m.url,
      name: m.name,
      mime: m.mime ?? null,
      size: Number.isFinite(m.size) ? m.size : null,
      publicId: m.publicId ?? null,
      instructions: m.instructions || '',
    }))
}

/**
 * Chuyển curriculum ở dạng UI sang body của BE (`createSchema` / `updateSchema`).
 *
 * Chỉ gửi field có mặt thật trong object đầu vào — `PATCH` dùng Zod
 * `.optional()` nên field vắng mặt sẽ KHÔNG bị ghi đè. Nhờ vậy khi editor
 * rút gọn bỏ `format` / `populationSuitability` / `techniques`, các giá trị cũ
 * trong DB vẫn được giữ nguyên thay vì bị reset về default.
 *
 * @param {object} curriculum
 * @returns {object}
 */
export function toCurriculumApiBody(curriculum) {
  const sessions = (curriculum.sessions || []).map((s, index) => {
    const number = s.number ?? index + 1
    return {
      number,
      // BE bắt buộc `title` không rỗng — buổi chưa đặt tên lấy tên mặc định
      // để lưu được cả draft thay vì trả 422 làm mất toàn bộ.
      title: s.title?.trim() || `Buổi ${number}`,
      durationMin: s.durationMin ?? curriculum.sessionDurationMin ?? 50,
      moduleIds: [...new Set(toArray(s.moduleIds))],
      objectives: s.objectives || [],
      agenda: toAgendaStrings(s.agenda),
      lessonPlan: s.lessonPlan || null,
      materials: toMaterialsBody(s.materials),
    }
  })

  const body = {
    title: curriculum.title,
    summary: curriculum.summary ?? null,
    targetSpecialty: curriculum.targetSpecialty ?? [],
    minSeverity: curriculum.minSeverity ?? 'mild',
    maxSeverity: curriculum.maxSeverity ?? 'severe',
    sessionDurationMin: curriculum.sessionDurationMin ?? 50,
    sessions,
  }

  // Field tuỳ chọn — chỉ gửi khi caller thực sự cung cấp.
  if (curriculum.shortTitle !== undefined) {
    body.shortTitle = curriculum.shortTitle ?? curriculum.title ?? null
  }
  if (curriculum.populationSuitability !== undefined) {
    body.populationSuitability = curriculum.populationSuitability || []
  }
  if (curriculum.format !== undefined) body.format = curriculum.format
  if (curriculum.techniques !== undefined) body.techniques = curriculum.techniques || []
  if (curriculum.source !== undefined) body.source = curriculum.source ?? null
  for (const field of [
    'subtitle',
    'level',
    'durationLabel',
    'outcomes',
    'scheduleNote',
    'recommendations',
    'testimonials',
    'facilitatorName',
    'facilitatorBio',
  ]) {
    if (curriculum[field] !== undefined) body[field] = curriculum[field]
  }

  return body
}

/**
 * Parse 1 field JSON của curriculum về mảng.
 *
 * BE parse sẵn các cột `ntext` (`targetSpecialty`, `populationSuitability`,
 * `techniques`, `objectives`, `agenda`) trước khi trả về. Nhưng response có
 * thể tới từ cache Redis cũ (TTL 10 phút) hoặc từ endpoint chưa parse
 * (`/curricula/templates`) — khi đó field vẫn là **chuỗi JSON**. FE gọi
 * `.map()` trực tiếp trên các field này → crash toàn trang.
 *
 * Vì vậy normalize ở biên: chuỗi JSON → mảng, mảng → giữ nguyên, hỏng →
 * mảng rỗng (nuốt lỗi, không làm sập trang).
 *
 * @param {unknown} raw
 * @returns {unknown[]}
 */
function toArray(raw) {
  if (Array.isArray(raw)) return raw
  if (typeof raw !== 'string' || !raw.trim()) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Ngược lại: curriculum từ BE về dạng UI.
 *
 * BE lưu `agenda` là chuỗi; UI cần `{ item, minutes }` để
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
    targetSpecialty: toArray(curriculum.targetSpecialty),
    populationSuitability: toArray(curriculum.populationSuitability),
    techniques: toArray(curriculum.techniques),
    outcomes: toArray(curriculum.outcomes),
    sessions: (curriculum.sessions || []).map((s) => ({
      ...s,
      description: s.description || '',
      moduleIds: toArray(s.moduleIds),
      objectives: toArray(s.objectives),
      agenda: toArray(s.agenda).map((a) =>
        typeof a === 'string' ? { item: a, minutes: 0 } : { minutes: 0, ...a },
      ),
      lessonPlan: s.lessonPlan || '',
      materials: toArray(s.materials),
    })),
  }
}
