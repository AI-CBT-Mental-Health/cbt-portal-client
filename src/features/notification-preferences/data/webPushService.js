/**
 * @file webPushService — Service Worker registration + VAPID public key fetch + subscribe.
 *
 * Flow:
 * 1. Register service worker `/sw.js` (Phase 9.2).
 * 2. Request notification permission (user click "Enable browser push").
 * 3. Subscribe voi VAPID public key.
 * 4. POST subscription len BE qua /notifications/push-subscribe.
 *
 * VAPID public key can lay tu BE (qua /notifications/vapid-public-key) hoac
 * truyen qua env build-time. Lay dynamic de tranh re-build khi rotate.
 */
import { subscribePush, unsubscribePush } from './notificationApi'

/** Lay VAPID public key tu BE. Neu loi → user disable nut "Enable push". */
export async function fetchVapidPublicKey() {
  const r = await fetch('/api/v1/notifications/vapid-public-key', {
    credentials: 'include',
  })
  if (!r.ok) throw new Error(`VAPID fetch failed: ${r.status}`)
  const data = await r.json()
  return data.publicKey
}

/**
 * Convert VAPID public key tu base64url sang Uint8array (nhu PushManager can).
 */
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

/**
 * Register service worker (idempotent).
 * @returns {Promise<ServiceWorkerRegistration|null>}
 */
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    console.warn('[webPush] Service Worker is not supported')
    return null
  }
  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    console.info('[webPush] Service Worker registered:', reg.scope)
    return reg
  } catch (err) {
    console.error('[webPush] Service Worker registration failed:', err)
    return null
  }
}

/**
 * Yeu cau user permission + subscribe + luu len BE.
 * Tra ve PushSubscription neu thanh cong, null neu user tu choi / loi.
 */
export async function enableBrowserPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Trình duyệt không hỗ trợ thông báo đẩy')
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    return null
  }

  const reg = await navigator.serviceWorker.ready
  const vapidKey = await fetchVapidPublicKey()

  const subscription = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidKey),
  })

  await subscribePush(subscription)
  return subscription
}

/** Unsubscribe + thong bao BE. */
export async function disableBrowserPush() {
  if (!('serviceWorker' in navigator)) return
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription()
  if (sub) {
    await sub.unsubscribe()
  }
  await unsubscribePush()
}

/** Lay subscription hien tai (neu co). */
export async function getCurrentSubscription() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null
  const reg = await navigator.serviceWorker.ready
  return reg.pushManager.getSubscription()
}
