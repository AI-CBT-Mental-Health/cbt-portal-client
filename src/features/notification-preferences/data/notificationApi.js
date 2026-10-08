/**
 * @file notificationApi — FE client cho /api/v1/notifications/*.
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
  const r = await httpClient.get('/notifications/preferences')
  return /** @type {NotificationPrefs} */ (r.data)
}

/**
 * PATCH /notifications/preferences
 * @param {Partial<NotificationPrefs>} patch
 */
export async function updatePreferences(patch) {
  const r = await httpClient.patch('/notifications/preferences', patch)
  return /** @type {NotificationPrefs} */ (r.data)
}

/**
 * POST /notifications/push-subscribe
 * @param {PushSubscription} subscription
 */
export async function subscribePush(subscription) {
  const r = await httpClient.post('/notifications/push-subscribe', { subscription })
  return r.data
}

/** POST /notifications/push-unsubscribe */
export async function unsubscribePush() {
  const r = await httpClient.post('/notifications/push-unsubscribe', {})
  return r.data
}

/** GET /notifications/logs */
export async function getNotificationLogs() {
  const r = await httpClient.get('/notifications/logs')
  return r.data
}
