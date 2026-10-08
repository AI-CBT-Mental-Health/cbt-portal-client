/**
 * @file accountApi — FE client cho /api/v1/account/*.
 *
 * Lưu ý: httpClient interceptor đã unwrap `resp.data`, nên return value từ
 * `httpClient.get/post/patch(...)` CHÍNH LÀ data object. Không cần `.data`.
 */
import { httpClient } from '@/core/http/httpClient'

/**
 * @typedef {Object} DeletionStatus
 * @property {boolean} hasPending
 * @property {'none'|'pending'|'confirmed'|'cancelled'|'executed'} status
 * @property {string|null} scheduledDeletionAt
 */

/** GET /account/deletion-status */
export async function getDeletionStatus() {
  const data = await httpClient.get('/account/deletion-status')
  return /** @type {DeletionStatus} */ (data)
}

/** POST /account/request-deletion */
export async function requestDeletion(reason) {
  return httpClient.post('/account/request-deletion', { reason: reason ?? undefined })
}

/** POST /account/confirm-deletion */
export async function confirmDeletion(confirmToken) {
  return httpClient.post('/account/confirm-deletion', { confirmToken })
}

/** POST /account/cancel-deletion */
export async function cancelDeletion() {
  return httpClient.post('/account/cancel-deletion', {})
}
