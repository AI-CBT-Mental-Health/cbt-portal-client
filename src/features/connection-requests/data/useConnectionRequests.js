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

import { apiFetch } from '@/core/http/httpClient'
import { toAppError } from '@/core/errors/AppError'

/**
 * @typedef {'pending'|'accepted'|'declined'|'cancelled'} ConnectionStatus
 *
 * @typedef {Object} ConnectionRequest
 * @property {string} id — ví dụ `cr-1739000000-a1b2c3`
 * @property {string} clientId
 * @property {string} counselorId
 * @property {ConnectionStatus} status
 * @property {string|null} message — lời nhắn kèm yêu cầu
 * @property {string|null} proposedAt — ISO datetime client muốn gặp
 * @property {string|null} declineReason
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {string|null} decidedAt
 * @property {string|null} decidedBy
 * @property {string|null} scheduledSessionId — Phase 4 sẽ set sau khi LLM
 *   tạo buổi hẹn proposed.
 * @property {object} [client] — populated khi counselor xem
 * @property {object} [counselor] — populated khi client xem
 */

const RESOURCE = 'connection-requests'

/** Query key cố định để mọi hook trong app cùng trỏ vào 1 cache entry. */
const LIST_KEY = [RESOURCE, 'me']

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
