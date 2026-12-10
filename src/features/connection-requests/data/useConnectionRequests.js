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
import { useMemo } from 'react'

import { toAppError } from '@/core/errors/AppError'
import { apiFetch } from '@/core/http/httpClient'
import { flattenInfinitePages, useInfiniteList } from '@/features/list-view/data/useInfiniteList'

/**
 * @typedef {'pending'|'approved'|'awaiting_client'|'accepted'|'declined'|'cancelled'|'terminated'} ConnectionStatus
 * @typedef {'client'|'supervisor'} ConnectionOrigin
 *
 * @typedef {Object} ConnectionRequest
 * @property {string} id — ví dụ `cr-1739000000-a1b2c3`
 * @property {string} clientId
 * @property {string} counselorId
 * @property {string|null} counselorName — tên TVV populate từ `users.fullName`
 * @property {ConnectionStatus} status
 * @property {ConnectionOrigin} origin — `client` tự chọn, `supervisor` đề xuất
 * @property {string|null} message — lời nhắn kèm yêu cầu
 * @property {string|null} proposedAt — ISO datetime client muốn gặp
 * @property {string|null} declineReason
 * @property {string|null} reviewNote — ghi chú của giám sát viên
 * @property {string|null} reviewedAt — thời điểm giám sát viên duyệt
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
 *
 * @typedef {Object} IntakeSummary
 * @property {string|null} ageGroup
 * @property {'no'|'yes'|'unsure'|null} safetyAnswer — câu trả lời an toàn tức thì
 * @property {string|null} broadGoal
 * @property {string|null} completedAt
 * @property {object|null} formulation — bản nháp 5P do server sinh từ câu
 *   chuyện: 5 nhóm yếu tố, `cbtHypothesis`, `riskAssessment` (level /
 *   rationale / immediateDanger), `severity`, `missingInformation`.
 * @property {string|null} intakeText
 *
 * @typedef {Object} ReviewRequestItem
 * @property {string} id
 * @property {string} clientId
 * @property {string|null} clientName
 * @property {string|null} clientEmail
 * @property {string} counselorId
 * @property {string|null} counselorName
 * @property {ConnectionStatus} status
 * @property {ConnectionOrigin} origin
 * @property {string|null} message
 * @property {string|null} declineReason
 * @property {string|null} reviewNote
 * @property {string|null} reviewedAt
 * @property {string} createdAt
 * @property {IntakeSummary|null} intake — phiên bản intake ĐÓNG BĂNG tại thời
 *   điểm yêu cầu được tạo (không phải bản mới nhất nếu client đã nộp lại).
 * @property {boolean} hasNewerIntake — client đã nộp intake mới hơn bản đóng
 *   băng; supervisor nên xem lại trước khi duyệt.
 */

const RESOURCE = 'connection-requests'

/**
 * Query key của `useMyConnectionRequests` (hook phẳng, `GET /me`).
 */
const LIST_KEY = [RESOURCE, 'me']

/**
 * Query key của list **phân trang cursor** (inbox / review).
 *
 * Các list này dùng `useInfiniteList` → key có tiền tố `'infinite'`.
 * React Query match theo **prefix** và **có hướng**: invalidate
 * `['connection-requests','inbox']` KHÔNG match
 * `['infinite','connection-requests','inbox']` → list sẽ không refresh.
 *
 * Vì vậy key của list phân trang phải trùng tiền tố với key thật.
 */
const INBOX_KEY = ['infinite', RESOURCE, 'inbox']
const REVIEW_KEY = ['infinite', RESOURCE, 'review']

/**
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   requests: ConnectionRequest[]
 * }>}
 */
export function useMyConnectionRequests({ enabled = true, page = 1, limit = 50 } = {}) {
  return useQuery({
    enabled,
    queryKey: [...LIST_KEY, { page, limit }],
    queryFn: async () => {
      const data = await apiFetch(`${RESOURCE}/me`, { params: { page, limit } })
      return {
        requests: data?.requests ?? [],
        total: data?.total ?? 0,
        summary: data?.summary,
        assignedCounselorId: data?.assignedCounselorId ?? null,
      }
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
 *   { counselorId: string, recommendationRunId?: string|null,
 *     intakeVersionId: string, message?: string|null, proposedAt?: string|null }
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
          // Lượt gợi ý AI đã tạo ra lựa chọn này — để supervisor xem lại
          // đúng lịch sử gợi ý khi duyệt. Bỏ hẳn khi không có.
          ...(input.recommendationRunId ? { recommendationRunId: input.recommendationRunId } : {}),
          // Phiên bản đánh giá client đang xem — BE chốt yêu cầu vào đúng bản
          // này và từ chối nếu đã có bản mới hơn.
          intakeVersionId: input.intakeVersionId,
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
 * Cursor pagination — trả shape phẳng (`requests`) cho tiện.
 *
 * @param {object} [options]
 * @param {'pending'|'approved'|'awaiting_client'|'accepted'|'declined'|'cancelled'|'terminated'} [options.status]
 *   - Lọc ở server. Bắt buộc khi list đã phân trang — lọc client-side chỉ
 *     thấy trang đầu nên có thể hiển thị rỗng dù vẫn còn dữ liệu.
 */
export function useCounselorInbox({ status } = {}) {
  const query = useInfiniteList({
    resource: `${RESOURCE}/inbox`,
    params: { status },
    queryKey: status ? [...INBOX_KEY, { status }] : INBOX_KEY,
  })

  const requests = useMemo(
    () => flattenInfinitePages(query.data?.pages, 'requests'),
    [query.data?.pages],
  )

  return { ...query, requests }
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
      // bien mat), dashboard client (severity/profile co the doi).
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
 * Phase D: `accept` của bác sĩ bị chặn ở server → message BE trả về là
 * nguyên nhân cụ thể ("Bác sĩ không thể tự nhận bệnh nhân...") — ưu tiên
 * message gốc từ BE thay vì message chung chung.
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
      return (
        appErr?.message ||
        (action === 'accept'
          ? 'Bạn không có quyền chấp nhận yêu cầu này. Yêu cầu phải được giám sát viên duyệt trước.'
          : `Bạn không có quyền ${verb} yêu cầu này.`)
      )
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

// ─── Phase D — Quy trình duyệt của Supervisor ─────────────────────────────────

/**
 * Danh sách yêu cầu chờ supervisor duyệt — `GET /connection-requests/review`.
 *
 * Mỗi request kèm `intake` để supervisor quyết định trên cơ sở hồ sơ lâm sàng,
 * không phải trên tên bác sĩ. `intake.formulation` là bản nháp 5P do server
 * sinh từ câu chuyện của bệnh nhân; `severity` có thể `null` (bệnh nhân chưa
 * có bản nháp đánh giá) — xem `features/connection-requests/
 * domain/reviewRisk.js` cho cách tính cờ khủng hoảng từ cả hai nguồn.
 *
 * Cursor pagination — trả shape phẳng (`requests`) cho tiện.
 */
export function useSupervisorReviewQueue({ status = 'pending', enabled = true } = {}) {
  const query = useInfiniteList({
    resource: `${RESOURCE}/review`,
    params: { status },
    enabled,
    queryKey: ['infinite', RESOURCE, 'review', { status }],
  })

  const requests = useMemo(
    () => flattenInfinitePages(query.data?.pages, 'requests'),
    [query.data?.pages],
  )

  return { ...query, requests }
}

/**
 * Supervisor duyệt yêu cầu — `POST /:id/supervisor-approve`.
 *
 * Sau khi duyệt:
 *  - Request status → `approved`.
 *  - Client được gán bác sĩ ngay (`assigned_counselor_id`).
 *  - Chat thread client ↔ bác sĩ được tạo.
 *  - Client nhận Alert `connection_approved`.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   { request: object, peerCancelled: string[], chatThreadId: string|null },
 *   import('@/core/errors/AppError').AppError,
 *   { id: string, note?: string|null }
 * >}
 */
export function useSupervisorApprove() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, note }) => {
      const data = await apiFetch(`${RESOURCE}/${encodeURIComponent(id)}/supervisor-approve`, {
        method: 'POST',
        body: note ? { note } : {},
      })
      return {
        request: data?.request,
        peerCancelled: data?.peerCancelled ?? [],
        chatThreadId: data?.chatThreadId ?? null,
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: REVIEW_KEY })
      qc.invalidateQueries({ queryKey: LIST_KEY })
      qc.invalidateQueries({ queryKey: INBOX_KEY })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

/**
 * Supervisor từ chối yêu cầu — `POST /:id/supervisor-reject`.
 *
 * - Không có `suggestedCounselorId` → request `declined`.
 * - Có `suggestedCounselorId` → tạo request mới `origin='supervisor'`,
 *   `status='awaiting_client'` để client xác nhận.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   { request: object, suggestion: object|null },
 *   import('@/core/errors/AppError').AppError,
 *   { id: string, reason: string, suggestedCounselorId?: string|null,
 *     recommendationRunId?: string|null }
 * >}
 */
export function useSupervisorReject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, reason, suggestedCounselorId, recommendationRunId }) => {
      const data = await apiFetch(`${RESOURCE}/${encodeURIComponent(id)}/supervisor-reject`, {
        method: 'POST',
        body: {
          reason,
          ...(suggestedCounselorId ? { suggestedCounselorId } : {}),
          // Gợi ý thay thế lấy từ lượt gợi ý nào (nếu có) để lưu vết.
          ...(recommendationRunId ? { recommendationRunId } : {}),
        },
      })
      return { request: data?.request, suggestion: data?.suggestion ?? null }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: REVIEW_KEY })
      qc.invalidateQueries({ queryKey: LIST_KEY })
      qc.invalidateQueries({ queryKey: INBOX_KEY })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

/**
 * Client xác nhận đề xuất của supervisor — `POST /:id/client-accept-suggestion`.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   { request: object, chatThreadId: string|null },
 *   import('@/core/errors/AppError').AppError,
 *   { id: string }
 * >}
 */
export function useClientAcceptSuggestion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id }) => {
      const data = await apiFetch(
        `${RESOURCE}/${encodeURIComponent(id)}/client-accept-suggestion`,
        {
          method: 'POST',
        },
      )
      return { request: data?.request, chatThreadId: data?.chatThreadId ?? null }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LIST_KEY })
      qc.invalidateQueries({ queryKey: REVIEW_KEY })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

/**
 * Client từ chối đề xuất của supervisor — `POST /:id/client-reject-suggestion`.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   { request: object },
 *   import('@/core/errors/AppError').AppError,
 *   { id: string }
 * >}
 */
export function useClientRejectSuggestion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id }) => {
      const data = await apiFetch(
        `${RESOURCE}/${encodeURIComponent(id)}/client-reject-suggestion`,
        {
          method: 'POST',
        },
      )
      return { request: data?.request }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LIST_KEY })
      qc.invalidateQueries({ queryKey: REVIEW_KEY })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

/**
 * Lịch sử các lượt gợi ý AI của một yêu cầu kết nối (supervisor) —
 * `GET /connection-requests/:id/recommendations`.
 *
 * Mỗi lượt là một lần AI xếp hạng dựa trên một phiên bản intake cụ thể:
 * `{ runs: [{ id, intakeVersionId, createdAt, status,
 *   recommendations: [{ counselorId, rank, explanation, profileSnapshot,
 *   eligible }] }] }`.
 *
 * Thay cho "ranked fallback" cũ: supervisor xem đúng những gì AI đã đề xuất
 * tại thời điểm đó, thay vì gọi lại xếp hạng với dữ liệu hiện tại.
 *
 * @param {string} requestId
 * @param {{ enabled?: boolean }} [options]
 */
export function useConnectionRequestRecommendations(requestId, { enabled = true } = {}) {
  return useQuery({
    queryKey: [RESOURCE, requestId, 'recommendations'],
    queryFn: () => apiFetch(`${RESOURCE}/${encodeURIComponent(requestId)}/recommendations`),
    enabled: enabled && Boolean(requestId),
    staleTime: 60 * 1000,
  })
}

/**
 * Helper parse lỗi từ BE cho luồng duyệt của supervisor.
 *
 * @param {unknown} err
 * @param {'approve'|'reject'} [action='approve']
 * @returns {string}
 */
export function explainReviewError(err, action = 'approve') {
  const appErr = toAppError(err)
  const verb = action === 'approve' ? 'duyệt' : 'từ chối'
  switch (appErr?.code) {
    case 'FORBIDDEN':
      return appErr?.message || `Bạn không có quyền ${verb} yêu cầu này.`
    case 'NOT_FOUND':
      return 'Yêu cầu này không còn tồn tại.'
    case 'CONFLICT':
      return 'Yêu cầu này đã được xử lý trước đó.'
    case 'VALIDATION_ERROR':
      return appErr?.message || 'Dữ liệu gửi lên không hợp lệ.'
    case 'TOO_MANY_REQUESTS':
      return 'Bạn đang thao tác quá nhanh. Vui lòng đợi vài giây rồi thử lại.'
    default:
      return appErr?.message || `Không thể ${verb} yêu cầu, vui lòng thử lại.`
  }
}
