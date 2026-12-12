/**
 * @file notificationApi — FE client cho /api/v1/notifications/*.
 *
 * Lưu ý: httpClient interceptor đã unwrap `resp.data`, nên return value từ
 * `httpClient.get/post/patch(...)` CHÍNH LÀ data object. Không cần `.data`.
 */
import { httpClient } from '@/core/http/httpClient'

/**
 * @typedef {Object} NotificationPrefs
 * @property {string} id
 * @property {string} userId
 * @property {boolean} emailEnabled
 * @property {boolean} smsEnabled
 * @property {boolean} webPushEnabled
 * @property {boolean} inAppEnabled
 * @property {string|null} phoneNumber
 * @property {string|null} quietHoursStart
 * @property {string|null} quietHoursEnd
 * @property {{subscribed:boolean}|null} webPushSubscription
 * @property {string} locale
 */

/** GET /notifications/preferences */
export async function getPreferences() {
  // httpClient interceptor đã unwrap: return value là data object.
  const data = await httpClient.get('/notifications/preferences')
  return /** @type {NotificationPrefs} */ (data)
}

/**
 * PATCH /notifications/preferences
 * @param {Partial<NotificationPrefs>} patch
 */
export async function updatePreferences(patch) {
  const data = await httpClient.patch('/notifications/preferences', patch)
  return /** @type {NotificationPrefs} */ (data)
}

/**
 * POST /notifications/push-subscribe
 * @param {PushSubscription} subscription
 */
export async function subscribePush(subscription) {
  return httpClient.post('/notifications/push-subscribe', { subscription })
}

/** POST /notifications/push-unsubscribe */
export async function unsubscribePush() {
  return httpClient.post('/notifications/push-unsubscribe', {})
}

/**
 * GET /notifications/logs — phân trang server-side.
 *
 * @param {{ page?: number, limit?: number }} [opts]
 * @returns {Promise<{ logs: object[], total: number, page: number, limit: number, hasMore: boolean }>}
 */
export async function getNotificationLogs(opts = {}) {
  const params = {}
  if (opts.page) params.page = opts.page
  if (opts.limit) params.limit = opts.limit
  return httpClient.get('/notifications/logs', { params })
}
