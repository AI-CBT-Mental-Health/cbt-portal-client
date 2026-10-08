/**
 * @file NotificationSettingsPage — trang cai dat notification.
 *
 * Hien thi 4 toggle channels:
 * - In-app (qua WebSocket) — default on, khong the tat.
 * - Email — SMTP qua Gmail.
 * - SMS — placeholder, default off (Phase 9.3).
 * - Web Push — yeu cau permission browser.
 *
 * Ngoai ra co Quiet Hours (start/end "HH:MM") va locale toggle vi/en.
 *
 * Luu y: Toggle "Web Push" yeu cau browser permission. Neu user tu choi
 * hoac browser khong ho tro → hien warning, giu checkbox off.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import {
  getPreferences,
  updatePreferences,
  getNotificationLogs,
} from '@/features/notification-preferences/data/notificationApi'
import {
  enableBrowserPush,
  disableBrowserPush,
  getCurrentSubscription,
  registerServiceWorker,
} from '@/features/notification-preferences/data/webPushService'
import { useAuthStore } from '@/stores/authStore'

const CHANNEL_INFO = [
  { key: 'inAppEnabled', label: 'In-app (WebSocket)', desc: 'Toast + bell icon trong app.' },
  { key: 'emailEnabled', label: 'Email', desc: 'Gui qua Gmail SMTP (toi Gmail cua ban).' },
  { key: 'smsEnabled', label: 'SMS', desc: 'Chua ho tro o MVP — luu tru so dien thoai.' },
  { key: 'webPushEnabled', label: 'Web Push', desc: 'Thong bao trinh duyet khi khong mo app.' },
]

export function NotificationSettingsPage() {
  const user = useAuthStore((s) => s.user)
  const [prefs, setPrefs] = useState(null)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  // Detect push support synchronously in render (browser features don't change).
  const pushSupported =
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  const [hasPushSub, setHasPushSub] = useState(false)
  const [error, setError] = useState(null)
  const hasLoadedRef = useRef(false)

  // Stable ref to load (declared below) so useEffect deps stay minimal.
  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const p = await getPreferences()
      setPrefs(p)
      try {
        const l = await getNotificationLogs()
        setLogs(Array.isArray(l?.logs) ? l.logs : [])
      } catch (logErr) {
        // Log fetch fail khong can blocking UI — set rong, hien thi "Chua co"
        console.warn('getNotificationLogs failed:', logErr)
        setLogs([])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tai that bai')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user) return
    if (!hasLoadedRef.current) {
      hasLoadedRef.current = true
      void load()
    }
    if (pushSupported) {
      void registerServiceWorker()
        .then(() => getCurrentSubscription())
        .then((sub) => {
          setHasPushSub(!!sub)
        })
        .catch(() => {
          /* ignore — push not configured */
        })
    }
  }, [user, pushSupported, load])

  async function save(patch) {
    setSaving(true)
    setError(null)
    try {
      const updated = await updatePreferences(patch)
      setPrefs(updated)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Luu that bai')
    } finally {
      setSaving(false)
    }
  }

  async function handlePushToggle() {
    if (!pushSupported) {
      setError('Trinh duyet khong ho tro Web Push')
      return
    }
    setError(null)
    try {
      if (prefs.webPushEnabled) {
        await disableBrowserPush()
        setHasPushSub(false)
        await save({ webPushEnabled: false })
      } else {
        const sub = await enableBrowserPush()
        if (!sub) {
          setError('Ban tu choi cap quyen notification, hoac trinh duyet tu choi.')
          return
        }
        setHasPushSub(true)
        await save({ webPushEnabled: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Loi push toggle')
    }
  }

  if (!user) {
    return <div className="p-8 text-sm text-gray-500">Vui long dang nhap.</div>
  }
  if (loading) {
    return <div className="p-8 text-sm text-gray-500">Dang tai cai dat...</div>
  }
  if (!prefs) {
    return <div className="p-8 text-sm text-red-600">{error ?? 'Loi tai prefs'}</div>
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold text-gray-900">Cai dat notification</h1>
      <p className="mt-1 text-sm text-gray-500">
        Chon kenh ban muon nhan thong bao. Quiet hours ap dung cho moi kenh tru crisis alert.
      </p>

      {error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="mt-6 space-y-3">
        <h2 className="text-lg font-medium text-gray-900">Kenh thong bao</h2>
        {CHANNEL_INFO.map((ch) => {
          const enabled = !!prefs[ch.key]
          return (
            <div
              key={ch.key}
              className="flex items-start justify-between rounded-lg border border-gray-200 bg-white p-4"
            >
              <div className="flex-1">
                <div className="font-medium text-gray-900">{ch.label}</div>
                <div className="mt-0.5 text-sm text-gray-500">{ch.desc}</div>
                {ch.key === 'webPushEnabled' && !pushSupported && (
                  <div className="mt-1 text-xs text-amber-600">
                    Trinh duyet khong ho tro Web Push.
                  </div>
                )}
                {ch.key === 'webPushEnabled' && pushSupported && !hasPushSub && enabled && (
                  <div className="mt-1 text-xs text-amber-600">
                    Chua co subscription trinh duyet. Bam Enable push de yeu cau quyen.
                  </div>
                )}
              </div>
              {ch.key === 'webPushEnabled' ? (
                <button
                  type="button"
                  onClick={handlePushToggle}
                  disabled={!pushSupported || saving}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                    enabled ? 'bg-blue-600' : 'bg-gray-300'
                  } ${!pushSupported ? 'opacity-50' : ''}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => save({ [ch.key]: !enabled })}
                  disabled={saving}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                    enabled ? 'bg-blue-600' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              )}
            </div>
          )
        })}
      </section>

      <section className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-lg font-medium text-gray-900">Quiet hours</h2>
        <p className="mt-0.5 text-sm text-gray-500">
          Trong khoang thoi gian nay, notification khong khan cap se khong gui. Crisis alert luon gui.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <label htmlFor="quiet-hours-start" className="text-sm text-gray-700">Tu</label>
          <input
            id="quiet-hours-start"
            type="time"
            value={prefs.quietHoursStart ?? ''}
            onChange={(e) => save({ quietHoursStart: e.target.value || null })}
            disabled={saving}
            className="rounded border border-gray-300 px-2 py-1 text-sm"
          />
          <label htmlFor="quiet-hours-end" className="text-sm text-gray-700">Den</label>
          <input
            id="quiet-hours-end"
            type="time"
            value={prefs.quietHoursEnd ?? ''}
            onChange={(e) => save({ quietHoursEnd: e.target.value || null })}
            disabled={saving}
            className="rounded border border-gray-300 px-2 py-1 text-sm"
          />
        </div>
      </section>

      <section className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-lg font-medium text-gray-900">Ngon ngu</h2>
        <div className="mt-2 flex gap-2">
          {['vi', 'en'].map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => save({ locale: loc })}
              disabled={saving}
              className={`rounded-md border px-3 py-1 text-sm ${
                prefs.locale === loc
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {loc === 'vi' ? 'Tieng Viet' : 'English'}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-lg font-medium text-gray-900">Lich su gan day</h2>
        {logs.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">Chua co notification nao.</p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100">
            {logs.slice(0, 20).map((l) => (
              <li key={l.id} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <div className="font-medium text-gray-900">{l.eventType}</div>
                  <div className="text-xs text-gray-500">
                    {l.channel} · {new Date(l.createdAt).toLocaleString('vi-VN')}
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    l.status === 'sent'
                      ? 'bg-green-100 text-green-700'
                      : l.status === 'failed'
                        ? 'bg-red-100 text-red-700'
                        : l.status === 'skipped'
                          ? 'bg-gray-100 text-gray-600'
                          : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {l.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
