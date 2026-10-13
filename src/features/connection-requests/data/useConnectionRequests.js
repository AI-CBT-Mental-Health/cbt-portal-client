/**
 * Connection Requests hooks — gọi `/connection-requests` của BE.
 *
 * Flow phía client (xem ADR-001 §4.2):
 *  - `useMyConnectionRequests()` — danh sách các yêu cầu kết nối của client
 *    đang đăng nhập (status pending/accepted/declined/cancelled).
 *  - `useCreateConnectionRequest()` — tạo yêu cầu mới tới counselor.
 *  - `useCancelConnectionRequest()` — huỷ yêu cầu đang pending.
 *
 * Phase 1: hard cap `MAX_PENDING_PER_CLIENT = 3`. Nếu client đã đủ 3 pending
 * mà gọi create, BE trả 409 CONFLICT với `code: MAX_PENDING_REACHED` — FE
 * hiển thị banner "Bạn đã gửi 3 yêu cầu, vui lòng chờ hoặc huỷ bớt".
 *
 * Phase 2 scope: chỉ là hook + UI. Phase 3 sẽ bổ sung `useCounselorInbox` +
 * accept/decline từ phía counselor.
 *
 * @file features/connection-requests/data/useConnectionRequests.js
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { toAppError } from '@/core/errors/AppError'
import { apiFetch } from '@/core/http/httpClient'

/**
 * @typedef {'pending'|'accepted'|'declined'|'cancelled'|'terminated'} ConnectionStatus
 *
 * @typedef {Object} ConnectionRequest
 * @property {string} id — ví dụ `cr-1739000000-a1b2c3`
 * @property {string} clientId
 * @property {string} counselorId
 * @property {string|null} counselorName — tên TVV populate từ `users.fullName`
 * @property {ConnectionStatus} status
 * @property {string|null} message — lời nhắn kèm yêu cầu
 * @property {string|null} proposedAt — ISO datetime client muốn gặp
 * @property {string|null} declineReason
 * @property {string} createdAt
 * @property {string|null} respondedAt
 * @property {string|null} terminateReason — set khi status='terminated'
 * @property {'client'|'therapist'|null} terminatedBy — ai chủ động ngắt kết nối
 *
 * BE `GET /connection-requests/me` populate `counselorName` (string) từ
 * `users.fullName` qua LEFT JOIN. inbox route populate `clientName/clientEmail`
 * theo hướng ngược lại.
 *
 * @typedef {Object} CounselorInboxItem
 * @property {string} id
 * @property {string} clientId
 * @property {string|null} clientName
 * @property {string|null} clientEmail
 * @property {ConnectionStatus} status
 * @property {string|null} message
 * @property {string|null} proposedAt
 * @property {string|null} declineReason
 * @property {string} createdAt
 * @property {string|null} respondedAt
 */

const RESOURCE = 'connection-requests'

/** Query key cố định để mọi hook trong app cùng trỏ vào 1 cache entry. */
const LIST_KEY = [RESOURCE, 'me']
const INBOX_KEY = [RESOURCE, 'inbox']

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   requests: ConnectionRequest[]
 * }>}
 */
export function useMyConnectionRequests() {
  return useQuery({
    queryKey: LIST_KEY,
    queryFn: async () => {
      const data = await apiFetch(`${RESOURCE}/me`)
      return { requests: data?.requests ?? [] }
    },
    staleTime: 15 * 1000,
  })
}

/**
 * Tạo yêu cầu kết nối mới.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   ConnectionRequest,
 *   import('@/core/errors/AppError').AppError,
 *   { counselorId: string, message?: string|null, proposedAt?: string|null }
 * >}
 */
export function useCreateConnectionRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input) => {
      const data = await apiFetch(RESOURCE, {
        method: 'POST',
        body: {
          counselorId: input.counselorId,
          message: input.message ?? null,
          proposedAt: input.proposedAt ?? null,
        },
      })
      return data?.request ?? data
    },
    onSuccess: () => {
      // Refresh cả list của client và dashboard (banner đếm pending).
      qc.invalidateQueries({ queryKey: LIST_KEY })
      qc.invalidateQueries({ queryKey: ['dashboard', 'client'] })
    },
  })
}

/**
 * Huỷ yêu cầu đang pending.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   ConnectionRequest,
 *   import('@/core/errors/AppError').AppError,
 *   { id: string }
 * >}
 */
export function useCancelConnectionRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id }) => {
      const data = await apiFetch(`${RESOURCE}/${encodeURIComponent(id)}/cancel`, {
        method: 'POST',
      })
      return data?.request ?? data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LIST_KEY })
      qc.invalidateQueries({ queryKey: ['dashboard', 'client'] })
    },
  })
}

/**
 * Counselor/supervisor/admin inbox — `GET /connection-requests/inbox`.
 *
 * BE tự giới hạn:
 *  - `therapist` chỉ thấy request gửi tới mình.
 *  - `supervisor` / `admin` thấy tất cả.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   requests: CounselorInboxItem[]
 * }>}
 */
export function useCounselorInbox() {
  return useQuery({
    queryKey: INBOX_KEY,
    queryFn: async () => {
      const data = await apiFetch(`${RESOURCE}/inbox`)
      return { requests: data?.requests ?? [] }
    },
    staleTime: 15 * 1000,
  })
}

/**
 * Counselor accept 1 request — `POST /:id/accept`.
 *
 * Sau khi accept thành công:
 *  - Request status → accepted.
 *  - Client's `assigned_counselor_id` được set.
 *  - Tất cả peer pending của cùng client bị cancel.
 *  - Client nhận Alert `connection_accepted`.
 *  - Dashboard client sẽ hiện banner "Đã được kết nối".
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   { request: ConnectionRequest, peerCancelled: string[] },
 *   import('@/core/errors/AppError').AppError,
 *   { id: string }
 * >}
 */
export function useAcceptConnectionRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id }) => {
      const data = await apiFetch(`${RESOURCE}/${encodeURIComponent(id)}/accept`, {
        method: 'POST',
      })
      return {
        request: data?.request,
        peerCancelled: data?.peerCancelled ?? [],
      }
    },
    onSuccess: () => {
      // Refresh inbox (giảm pending), client list (nếu supervisor xem tất cả),
      // dashboard counselor (số pending badge), dashboard client (banner).
      qc.invalidateQueries({ queryKey: INBOX_KEY })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      // List của client side cũng thay đổi vì peer bị cancel.
      qc.invalidateQueries({ queryKey: LIST_KEY })
    },
  })
}

/**
 * Counselor decline 1 request — `POST /:id/decline`.
 *
 * BE bắt buộc `declineReason` (1-500 ký tự). Sau khi decline:
 *  - Request status → declined.
 *  - Client nhận Alert `connection_declined` với reason.
 *  - Lần tới client load `/client/counselors`, counselor này sẽ bị loại
 *    (Phase 6 sẽ implement exclude-declined).
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   { request: ConnectionRequest },
 *   import('@/core/errors/AppError').AppError,
 *   { id: string, declineReason: string }
 * >}
 */
export function useDeclineConnectionRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, declineReason }) => {
      const data = await apiFetch(`${RESOURCE}/${encodeURIComponent(id)}/decline`, {
        method: 'POST',
        body: { declineReason },
      })
      return { request: data?.request }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: INBOX_KEY })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: LIST_KEY })
    },
  })
}

/**
 * Terminate 1 connection đã accepted — `POST /:id/terminate`.
 *
 * Use case:
 *  - Client muon doi counselor (sau khi da accept, trong qua trinh dieu tri
 *    khong con phu hop).
 *  - Therapist muon chuyen case (benh nhan can level cao hon, vv).
 *
 * Sau khi terminate thanh cong:
 *  - Request status → 'terminated'.
 *  - Client's `assigned_counselor_id` → NULL.
 *  - Peer pending CUA CLIENT khong bi cancel (client co the gui request moi
 *    toi TVV khac ngay lap tuc, khong can doi).
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   { request: ConnectionRequest, assignedCounselorCleared: boolean },
 *   import('@/core/errors/AppError').AppError,
 *   { id: string, reason?: string|null }
 * >}
 */
export function useTerminateConnectionRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, reason }) => {
      const data = await apiFetch(`${RESOURCE}/${encodeURIComponent(id)}/terminate`, {
        method: 'POST',
        body: { reason: reason ?? null },
      })
      return {
        request: data?.request,
        assignedCounselorCleared: Boolean(data?.assignedCounselorCleared),
      }
    },
    onSuccess: () => {
      // Refresh list (status thay doi), dashboard (banner assigned counselor
      // bien mat), dashboard client (phq9/profile co the doi).
      qc.invalidateQueries({ queryKey: LIST_KEY })
      qc.invalidateQueries({ queryKey: INBOX_KEY })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

/**
 * Helper parse lỗi từ BE cho counselor accept/decline. Thường là 403/404/409
 * (request không thuộc counselor, hoặc không ở trạng thái pending nữa).
 *
 * @param {unknown} err
 * @param {'accept'|'decline'} [action='accept']
 * @returns {string}
 */
export function explainRespondError(err, action = 'accept') {
  const appErr = toAppError(err)
  const verb = action === 'accept' ? 'chấp nhận' : 'từ chối'
  switch (appErr?.code) {
    case 'FORBIDDEN':
      return `Bạn không có quyền ${verb} yêu cầu này.`
    case 'NOT_FOUND':
      return 'Yêu cầu này không còn tồn tại.'
    case 'CONFLICT':
      return 'Yêu cầu này đã được phản hồi trước đó.'
    case 'TOO_MANY_REQUESTS':
      return 'Bạn đang thao tác quá nhanh. Vui lòng đợi vài giây rồi thử lại.'
    default:
      return appErr?.message || `Không thể ${verb} yêu cầu, vui lòng thử lại.`
  }
}

/**
 * Helper lọc ra các request đang pending — dùng cho banner dashboard +
 * trang My Requests (sắp xếp pending trước).
 *
 * @param {ConnectionRequest[]|undefined} requests
 * @returns {ConnectionRequest[]}
 */
export function filterPending(requests) {
  return (requests || []).filter((r) => r?.status === 'pending')
}

/**
 * Helper parse lỗi từ BE thành message thân thiện với client.
 * BE có thể trả `{ code: 'MAX_PENDING_REACHED' }` hoặc `{ code: 'COUNSELOR_DECLINED' }`...
 *
 * @param {unknown} err
 * @returns {string}
 */
export function explainCreateError(err) {
  const appErr = toAppError(err)
  switch (appErr?.code) {
    case 'MAX_PENDING_REACHED':
      return 'Bạn đã gửi tối đa 3 yêu cầu đang chờ. Vui lòng huỷ bớt hoặc chờ phản hồi trước khi gửi thêm.'
    case 'ALREADY_HAS_COUNSELOR':
      return 'Bạn đã có tham vấn viên được gán. Vui lòng liên hệ tham vấn viên hiện tại hoặc yêu cầu quản lý hỗ trợ.'
    case 'COUNSELOR_DECLINED':
      return 'Bạn đã từng bị tham vấn viên này từ chối, không thể gửi lại yêu cầu.'
    case 'COUNSELOR_NOT_FOUND':
      return 'Không tìm thấy tham vấn viên này.'
    case 'FORBIDDEN':
      return 'Bạn không có quyền gửi yêu cầu kết nối.'
    default:
      return appErr?.message || 'Không thể gửi yêu cầu, vui lòng thử lại.'
  }
}
