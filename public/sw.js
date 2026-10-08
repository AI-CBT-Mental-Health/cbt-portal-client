// sw.js — Service Worker cho CBT Portal.
// Phase 9.2: Nhan Web Push tu BE, hien thi Notification native + click mo actionUrl.

/* eslint-disable no-restricted-globals */

self.addEventListener('install', (event) => {
  console.info('[sw] Installing service worker')
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  console.info('[sw] Activating service worker')
  event.waitUntil(self.clients.claim())
})

/**
 * Push event handler.
 * Payload JSON shape (gui tu BE webPushChannel.ts):
 *   { title, body, icon, badge, data: { eventType, actionUrl, data } }
 */
self.addEventListener('push', (event) => {
  if (!event.data) return

  let payload
  try {
    payload = event.data.json()
  } catch (err) {
    console.error('[sw] Push payload parse error:', err)
    return
  }

  const title = payload.title ?? 'CBT Portal'
  const options = {
    body: payload.body ?? '',
    icon: payload.icon ?? '/favicon.svg',
    badge: payload.badge ?? '/favicon.svg',
    data: payload.data ?? {},
    tag: payload.data?.eventType ?? 'cbt-portal',
    requireInteraction: payload.data?.eventType === 'crisis_alert',
    vibrate: payload.data?.eventType === 'crisis_alert' ? [200, 100, 200, 100, 200] : [200],
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

/**
 * Notification click handler.
 * Mo actionUrl trong 1 tab cua app (hoac focus neu da mo).
 */
self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const actionUrl = event.notification.data?.actionUrl
  const targetUrl = actionUrl ? new URL(actionUrl, self.location.origin).toString() : '/'

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.navigate(targetUrl)
            return client.focus()
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl)
        }
      }),
  )
})

/**
 * Push subscription expired → unsubscribe.
 */
self.addEventListener('pushsubscriptionchange', (event) => {
  console.info('[sw] Push subscription changed/expired')
  // Re-subscribe se do FE xu ly khi user mo app lai.
})
