/**
 * @file accountApi — FE client cho /api/v1/account/*.
 */
import { httpClient } from '@/core/http/httpClient'

/**
 * @typedef {Object} DeletionStatus
 * @property {boolean} hasPending
 * @property {'none'|'pending'|'confirmed'|'completed'|'cancelled'} status
 * @property {string|null} scheduledDeletionAt
 */

/** GET /account/deletion-status */
export async function getDeletionStatus() {
  const r = await httpClient.get('/account/deletion-status')
  return /** @type {DeletionStatus} */ (r.data)
}

/** POST /account/request-deletion */
export async function requestDeletion(reason) {
  const r = await httpClient.post('/account/request-deletion', { reason: reason ?? undefined })
  return r.data
}

/** POST /account/confirm-deletion */
export async function confirmDeletion(confirmToken) {
  const r = await httpClient.post('/account/confirm-deletion', { confirmToken })
  return r.data
}

/** POST /account/cancel-deletion */
export async function cancelDeletion() {
  const r = await httpClient.post('/account/cancel-deletion', {})
  return r.data
}
