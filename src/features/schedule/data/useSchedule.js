import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'
import { getCurrentUser } from '@/data/mockAuth'

/**
 * @file Schedule data hooks — đọc/ghi `/schedule/sessions` + `/schedule/recurring-rules`.
 *
 * BE đã ép lọc theo vai trò: client chỉ thấy lịch của chính mình
 * (`clientId = req.user.id`), nên hook không cần truyền `clientId` khi là
 * client. Tham vấn viên thì lọc theo `counselorId` (mặc định là chính họ) hoặc
 * theo bệnh nhân đang xem hồ sơ.
 */

const RESOURCE = 'schedule'
const SESSIONS_KEY = [RESOURCE, 'sessions']
const RULES_KEY = [RESOURCE, 'recurring-rules']

/**
 * Chuẩn hoá session từ BE về shape mà UI dùng.
 *
 * Khác biệt:
 *  - BE lưu `durationMin`, UI đọc `duration` (đã quen từ `schedule.json`).
 *  - BE không có cột `description`/`location` — chỉ có `notes`. Gộp `notes`
 *    vào `description` để phần "Xem trước buổi học" không mất thông tin, và
 *    giữ `notes` nguyên vẹn cho ô ghi chú lâm sàng.
 *  - `status` BE dùng `no-show` (gạch ngang), UI hiển thị thẳng nên giữ nguyên.
 *
 * @param {object} session
 * @returns {object} session mới, không mutate input
 */
function toSessionShape(session) {
  if (!session) return session
  return {
    ...session,
    duration: session.duration ?? session.durationMin ?? 50,
    description: session.description ?? session.notes ?? '',
  }
}

/**
 * @param {{ counselorId?: string, clientId?: string, status?: string, from?: string, to?: string }} [filters]
 */
export function useScheduleSessionsQuery(filters = {}) {
  return useQuery({
    queryKey: [...SESSIONS_KEY, filters],
    queryFn: async () => {
      const sessions = []
      let cursor = {}
      for (;;) {
        const data = await apiFetch(`${RESOURCE}/sessions`, { params: { ...filters, ...cursor } })
        sessions.push(...(data?.sessions || []).map(toSessionShape))
        if (!data?.nextCursor) break
        cursor = data.nextCursor
      }
      return { sessions }
    },
    staleTime: 30 * 1000,
  })
}

/**
 * Danh sách buổi hẹn.
 *
 * Mặc định lấy lịch của tham vấn viên đang đăng nhập; client thì BE tự giới
 * hạn về lịch của mình nên không cần tham số.
 */
export function useSchedule() {
  const user = getCurrentUser()
  const filters = user?.role === 'therapist' ? { counselorId: user.id } : {}
  return useScheduleSessionsQuery(filters)
}

export function useRecurringRules() {
  return useQuery({
    queryKey: [RESOURCE, 'recurring-rules'],
    queryFn: () => apiFetch(`${RESOURCE}/recurring-rules`),
    staleTime: 60 * 60 * 1000,
  })
}

/**
 * Hook đọc danh sách buổi hẹn đã được nạp, ở bất kỳ trang nào.
 *
 * VÌ SAO CẦN: nhiều trang chỉ đọc lịch mà không tự gọi `useSchedule` (ví dụ
 * `/therapist/clients` mở hộp giao bài tập cần biết bệnh nhân đang học buổi
 * nào). Hook này tự gọi query 1 lần rồi trả về mảng session — mọi màn hình
 * cùng đọc 1 nguồn, không cần truyền dữ liệu xuống từ trang cha.
 *
 * @param {object} [filters] — xem `useScheduleSessionsQuery`
 * @returns {{sessions: object[], isLoading: boolean, isError: boolean}}
 */
export function useScheduleSessions(filters = {}) {
  const { data, isLoading, isError } = useScheduleSessionsQuery(filters)
  return { sessions: data?.sessions || [], isLoading, isError }
}

/**
 * 1 buổi hẹn aggregate (session + client progress + curriculum) — dùng cho
 * trang Phòng phiên của tham vấn viên (`/therapist/session-room/:id`).
 *
 * Endpoint BE: `GET /sessions/:id` (mount tại `/sessions`, không phải
 * `/schedule/sessions` — BE tách riêng vì aggregate span 4 module).
 *
 * Cache key: `[RESOURCE, 'sessions', 'detail', sessionId]` để không đụng
 * cache với `useScheduleSessionsQuery` (key có filter object).
 *
 * @param {string} sessionId
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   session: object|null,
 *   clientProgress: {
 *     severityLatest: object|null,
 *     severityTrend: object[],
 *     moodLogsRecent: object[],
 *     homeworkRecent: object[]
 *   }|null,
 *   curriculumContext: object|null
 * }>}
 */
export function useSession(sessionId) {
  return useQuery({
    queryKey: [...SESSIONS_KEY, 'detail', sessionId],
    queryFn: async () => {
      const data = await apiFetch(`sessions/${encodeURIComponent(sessionId)}`)
      return {
        session: data?.session ? toSessionShape(data.session) : null,
        clientProgress: data?.clientProgress ?? null,
        curriculumContext: data?.curriculumContext ?? null,
      }
    },
    enabled: !!sessionId,
    staleTime: 30 * 1000,
  })
}

/**
 * Chuẩn hoá body gửi lên BE.
 *
 * UI dùng `duration` / `description` (từ `schedule.json` cũ), BE đòi
 * `durationMin` và không có `description` (nội dung ghi chú nằm ở `notes`).
 * Gửi thừa field lạ sẽ bị Zod `.object()` bỏ qua nên không lỗi, nhưng gửi
 * nhầm `duration` thì BE nhận `durationMin` mặc định 50 — lịch sẽ hiển thị sai
 * thời lượng mà không có bất kỳ cảnh báo nào.
 *
 * @param {object} body
 * @returns {object}
 */
export function toSessionApiBody(body) {
  const { id, duration, description, status, ...rest } = body
  return {
    ...rest,
    ...(duration != null ? { durationMin: duration } : {}),
    // `description` chỉ tồn tại ở UI. Nội dung thật lưu ở `notes` — gộp vào
    // để không mất mô tả buổi học.
    ...(description && !rest.notes ? { notes: description } : {}),
    ...(status ? { status } : {}),
  }
}

/** Đặt buổi hẹn mới (có thể lặp theo `recurringRuleId`). */
export function useCreateSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {object} */ body) =>
      apiFetch(`${RESOURCE}/sessions`, { method: 'POST', body: toSessionApiBody(body) }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: SESSIONS_KEY }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
        queryClient.invalidateQueries({ queryKey: ['learning-room'] }),
      ]),
  })
}

/** Sửa buổi hẹn: đổi giờ, đổi trạng thái (hoàn thành / huỷ / không đến). */
export function useUpdateSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{id: string}} */ { id, ...body }) =>
      apiFetch(`${RESOURCE}/sessions/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: toSessionApiBody(body),
      }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: SESSIONS_KEY }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['learning-room'] }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]),
  })
}

/** Huỷ buổi hẹn — BE xoá mềm và chuyển trạng thái sang `cancelled`. */
export function useDeleteSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{id: string}} */ { id }) =>
      apiFetch(`${RESOURCE}/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: SESSIONS_KEY }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
        queryClient.invalidateQueries({ queryKey: ['learning-room'] }),
      ]),
  })
}
