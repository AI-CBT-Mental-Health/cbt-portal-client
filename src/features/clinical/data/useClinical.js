import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'
import { toBackendMood } from '@/features/mood/domain/moods'
import { getCurrentUser } from '@/stores/authStore'

/**
 * @file Clinical data hooks — mood log và safety plan.
 *
 * Không còn bảng hỏi thang đo trầm cảm/lo âu: luồng đánh giá chuyển sang narrative 5P ở
 * `features/intake`. Các hook chấm điểm và lịch sử thang đo đã được xoá cùng
 * màn hình sàng lọc; mood log và safety plan (tính năng an toàn) vẫn giữ.
 */

const CLIENTS = 'clients'
const MINE = 'me'

/**
 * Id của bệnh nhân đang đăng nhập.
 *
 * BE ép `clientId = req.user.id` cho role `client` ở các route scoring, nên
 * FE gửi chính id của mình cũng an toàn — và cần thiết cho các route chỉ
 * chấp nhận `:id` trong path.
 *
 * @returns {string|null}
 */
function selfClientId() {
  const user = getCurrentUser()
  return user?.role === 'client' ? user.id : null
}

/** Khoá query ổn định cho lịch sử của 1 bệnh nhân. */
function historyKey(clientId, kind) {
  return [CLIENTS, clientId, kind]
}

// ---------------------------------------------------------------------------
// Mood log
// ---------------------------------------------------------------------------

/**
 * Mood log gần nhất của bệnh nhân.
 *
 * BE trả `{ 'mood-logs': [...] }` (khoá có dấu gạch, đúng tên path) — hook
 * chuẩn hoá lại thành `moods` để UI không phải nhớ khoá nào.
 *
 * @param {string} [clientId]
 */
export function useMoodLogs(clientId) {
  const id = clientId || selfClientId()
  return useQuery({
    queryKey: historyKey(id, 'mood-logs'),
    queryFn: async () => {
      const data = await apiFetch(`${CLIENTS}/${encodeURIComponent(id)}/mood-logs`)
      return { moods: data?.['mood-logs'] || [] }
    },
    enabled: !!id,
    staleTime: 30 * 1000,
  })
}

/**
 * Ghi 1 mood log.
 *
 * `MoodLog.mood` là thang **0-10** ở BE, còn form FE dùng thang 1-5 (5 mặt
 * cảm xúc). Quy đổi ở đây để bác sĩ đọc dashboard không phải tự nhân 2.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useCreateMoodLog() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{ mood: number, note?: string, date?: string }} */ input) => {
      const clientId = selfClientId()
      if (!clientId) throw new Error('Chỉ bệnh nhân mới ghi được mood log.')
      return apiFetch(`${CLIENTS}/${encodeURIComponent(clientId)}/mood-logs`, {
        method: 'POST',
        body: {
          loggedOn: input.date || new Date().toISOString().slice(0, 10),
          // Thang 1-5 → số nguyên 0-10 của BE (cột `int`).
          mood: toBackendMood(input.mood),
          note: input.note ?? null,
        },
      })
    },
    onSuccess: () => {
      const clientId = selfClientId()
      if (!clientId) return
      queryClient.invalidateQueries({ queryKey: historyKey(clientId, 'mood-logs') })
      queryClient.invalidateQueries({ queryKey: [CLIENTS, clientId, 'dossier'] })
    },
  })
}

// ---------------------------------------------------------------------------
// Safety plan (Stanley-Brown 6 bước)
// ---------------------------------------------------------------------------

/**
 * Safety plan đang active của bệnh nhân.
 *
 * Chọn route `/crisis/safety-plan/:clientId` (có Zod + trả kèm `validation`)
 * thay vì `GET /clients/:id/safety-plan` cũ — route mới trả envelope
 * `{ plan, validation }` giống hệt `POST` nên chỉ cần 1 hàm chuyển đổi.
 *
 * @param {string} [clientId]
 */
export function useSafetyPlan(clientId) {
  const id = clientId || selfClientId()
  return useQuery({
    queryKey: historyKey(id, 'safety-plan'),
    queryFn: () => apiFetch(`crisis/safety-plan/${encodeURIComponent(id)}`),
    enabled: !!id,
    staleTime: 30 * 1000,
  })
}

/**
 * Lưu safety plan.
 *
 * BE chỉ nhận `clientId` khi gọi bằng `POST /crisis/safety-plan`; nếu đã có
 * plan rồi thì `PUT /crisis/safety-plan/:id` để không sinh plan trùng (BE tự
 * deactivate plan cũ nhưng vẫn giữ dòng lịch sử — lịch sử là điều cần giữ
 * trong hồ sơ lâm sàng).
 *
 * @param {{ plan: object, planId?: string }} input
 * @returns {import('@tanstack/react-query').UseMutationResult<{
 *   plan: object, validation: object, completionPercent: number,
 * }>}
 */
export function useSaveSafetyPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (/** @type {{ plan: object, planId?: string }} */ input) => {
      const clientId = selfClientId()
      if (!clientId) throw new Error('Chỉ bệnh nhân mới tạo được safety plan.')
      // `POST` chỉ nhận 7 bước + location + emergencyContact; `id`/`createdAt` là
      // field của FE nên không gửi lên (BE khai báo `.object()` nên field lạ bị
      // bỏ qua, nhưng gửi rõ ràng hơn).
      const {
        warningSigns,
        internalCoping,
        socialDistractions,
        supportContacts,
        professionalContacts,
        lethalMeans,
        reasonsToLive,
        location,
        emergencyContact,
      } = input.plan
      const body = {
        clientId,
        warningSigns,
        internalCoping,
        socialDistractions,
        supportContacts,
        professionalContacts,
        lethalMeans,
        reasonsToLive,
        location: location ?? '',
        emergencyContact: emergencyContact ?? '',
      }
      return input.planId
        ? apiFetch(`crisis/safety-plan/${encodeURIComponent(input.planId)}`, {
            method: 'PUT',
            body,
          })
        : apiFetch('crisis/safety-plan', { method: 'POST', body })
    },
    onSuccess: () => {
      const clientId = selfClientId()
      if (clientId) {
        queryClient.invalidateQueries({ queryKey: historyKey(clientId, 'safety-plan') })
        queryClient.invalidateQueries({ queryKey: [CLIENTS, clientId, 'dossier'] })
      }
    },
  })
}

/**
 * Phát hiện khủng hoảng trên server.
 *
 * `POST /crisis/detect` chạy `detectCrisis` giống hệt bản FE nhưng kèm audit
 * trail khi severity >= medium — đây là yêu cầu HIPAA/audit bắt buộc, bản
 * chạy trong trình duyệt không ai ghi lại được. FE vẫn giữ bản local làm
 * fallback tức thời (hiển thị ngay không cần round-trip), nhưng quyết định
 * cuối cùng lấy từ server.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<{
 *   severity: string, flaggedTerms: string[], recommendation: string,
 *   actions: object[], hotlines: object[], hardBlock: boolean,
 * }>}
 */
export function useDetectCrisis() {
  return useMutation({
    mutationFn: (/** @type {{ text: string, location?: string }} */ input) =>
      apiFetch('crisis/detect', {
        method: 'POST',
        body: {
          text: input.text,
          location: input.location,
        },
      }),
  })
}

export { MINE }
