/**
 * Claim & Reassign hooks — gọi `/clients` của BE.
 *
 * Phase 5A (ADR-001 §4.3):
 *  - `useUnassignedClients()` — danh sách bệnh nhân chưa được gán counselor
 *    nào. Therapist dùng để tìm ca cần nhận; supervisor dùng để audit.
 *  - `useClaimClient()` — therapist tự gán mình làm counselor cho 1 ca
 *    unassigned. Sau khi claim, mọi `connection_requests` pending của client
 *    đó sẽ bị huỷ (cancel với `via: 'claim'`).
 *  - `useReassignClient()` — supervisor/admin đổi counselor cho client.
 *    counselorId = null để gỡ counselor hiện tại.
 *
 * Lưu ý: hook này KHÔNG can thiệp vào heuristic/LLM ở accept flow — chỉ tác
 * động lên `client_profiles.assigned_counselor_id`. Accept flow riêng (xem
 * `features/connection-requests/data/useConnectionRequests.js`).
 *
 * @file features/clients/data/useClaimClient.js
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

const RESOURCE = 'clients'

/** Query key cố định cho mọi hook liên quan claim/reassign. */
const LIST_KEY = ['clients', 'mine']
const UNASSIGNED_KEY = ['clients', 'unassigned']

/**
 * Danh sách bệnh nhân CHƯA được gán counselor.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   clients: Array<{ id: string, fullName: string, anonCode: string, ... }>
 * }>}
 */
export function useUnassignedClients() {
  return useQuery({
    queryKey: UNASSIGNED_KEY,
    queryFn: async () => {
      const data = await apiFetch(RESOURCE, { params: { unassigned: 'true' } })
      return { clients: data?.clients ?? [] }
    },
    staleTime: 30 * 1000,
  })
}

/**
 * Therapist tự gán mình làm counselor cho 1 bệnh nhân unassigned.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   { clientId: string, assignedCounselorId: string, pendingCancelled: string[] },
 *   import('@/core/errors/AppError').AppError,
 *   { clientId: string }
 * >}
 */
export function useClaimClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ clientId }) => {
      const data = await apiFetch(`${RESOURCE}/${encodeURIComponent(clientId)}/claim`, {
        method: 'POST',
      })
      return {
        clientId: data?.clientId,
        assignedCounselorId: data?.assignedCounselorId,
        pendingCancelled: data?.pendingCancelled ?? [],
      }
    },
    onSuccess: () => {
      // Refresh cả 3 list liên quan.
      qc.invalidateQueries({ queryKey: UNASSIGNED_KEY })
      qc.invalidateQueries({ queryKey: LIST_KEY })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      // Connection request list (peer cancelled có thể hiển thị).
      qc.invalidateQueries({ queryKey: ['connection-requests'] })
    },
  })
}

/**
 * Supervisor/admin reassign counselor cho 1 client. Đặt `counselorId: null`
 * để gỡ counselor hiện tại.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   { clientId: string, assignedCounselorId: string|null, previousCounselorId: string|null, changed: boolean, pendingCancelled: string[] },
 *   import('@/core/errors/AppError').AppError,
 *   { clientId: string, counselorId: string|null }
 * >}
 */
export function useReassignClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ clientId, counselorId }) => {
      const data = await apiFetch(
        `${RESOURCE}/${encodeURIComponent(clientId)}/assigned-counselor`,
        {
          method: 'PATCH',
          body: { counselorId },
        },
      )
      return {
        clientId: data?.clientId,
        assignedCounselorId: data?.assignedCounselorId,
        previousCounselorId: data?.previousCounselorId,
        changed: data?.changed ?? false,
        pendingCancelled: data?.pendingCancelled ?? [],
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: UNASSIGNED_KEY })
      qc.invalidateQueries({ queryKey: LIST_KEY })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['connection-requests'] })
    },
  })
}
