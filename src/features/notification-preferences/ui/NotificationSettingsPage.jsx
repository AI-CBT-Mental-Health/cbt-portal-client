import { Bell, Clock3, Globe2, History } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { EditorialHero, EditorialSection, Switch } from '@/components/ui'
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
  {
    key: 'inAppEnabled',
    label: 'Trong ứng dụng',
    desc: 'Thông báo trong hộp thư và biểu tượng chuông.',
  },
  { key: 'emailEnabled', label: 'Email', desc: 'Gửi tới địa chỉ email trong hồ sơ của bạn.' },
  { key: 'smsEnabled', label: 'SMS', desc: 'SMS chưa khả dụng; lựa chọn sẽ được lưu.' },
  { key: 'webPushEnabled', label: 'Trình duyệt', desc: 'Nhận thông báo khi không mở ứng dụng.' },
]

export function NotificationSettingsPage() {
  const user = useAuthStore((s) => s.user)
  const [prefs, setPrefs] = useState(null)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const pushSupported =
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    typeof window !== 'undefined' &&
    'PushManager' in window
  const [hasPushSub, setHasPushSub] = useState(false)
  const [error, setError] = useState(null)
  const hasLoadedRef = useRef(false)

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
        console.warn('getNotificationLogs failed:', logErr)
        setLogs([])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tải thất bại')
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
        .then((sub) => setHasPushSub(!!sub))
        .catch(() => {})
    }
  }, [user, pushSupported, load])

  async function save(patch) {
    setSaving(true)
    setError(null)
    try {
      const updated = await updatePreferences(patch)
      setPrefs(updated)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lưu thất bại')
    } finally {
      setSaving(false)
    }
  }

  async function handlePushToggle() {
    if (!pushSupported) {
      setError('Trình duyệt không hỗ trợ Web Push')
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
          setError('Bạn từ chối cấp quyền notification, hoặc trình duyệt từ chối.')
          return
        }
        setHasPushSub(true)
        await save({ webPushEnabled: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi push toggle')
    }
  }

  if (!user) return <div className="p-8 text-sm text-slate-500">Vui lòng đăng nhập.</div>
  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-10">
        <EditorialHero
          eyebrow="Tài khoản."
          title="Thông báo"
          em="& email"
          description="Đang tải tuỳ chọn của bạn…"
        />
        <div className="h-40 animate-pulse bg-slate-50" />
      </div>
    )
  }
  if (!prefs) {
    return (
      <div className="mx-auto max-w-4xl space-y-8">
        <EditorialHero
          eyebrow="Tài khoản."
          title="Thông báo"
          em="& email"
          description="Không tải được tuỳ chọn thông báo."
        />
        <div
          role="alert"
          className="border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error ?? 'Lỗi tải tuỳ chọn.'}
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="border-b border-slate-800 pb-1 text-sm font-medium"
        >
          Thử tải lại
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Tài khoản."
        title="Thông báo"
        em="& email"
        description="Quản lý kênh nhận tin, giờ yên lặng và ngôn ngữ thông báo. Cảnh báo khủng hoảng luôn được gửi."
      />

      {error && (
        <div
          role="alert"
          className="border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <EditorialSection eyebrow="Một." title="Kênh nhận tin" animationDelay={100}>
        <ul className="divide-y divide-slate-200">
          {CHANNEL_INFO.map((channel) => {
            const enabled = !!prefs[channel.key]
            const isPush = channel.key === 'webPushEnabled'
            const disabled = saving || (isPush && !pushSupported)
            return (
              <li key={channel.key} className="flex items-center gap-4 py-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-slate-200 text-slate-600">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-900">{channel.label}</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{channel.desc}</p>
                  {isPush && !pushSupported && (
                    <p className="mt-1 text-xs text-amber-700">
                      Trình duyệt không hỗ trợ Web Push.
                    </p>
                  )}
                  {isPush && pushSupported && !hasPushSub && enabled && (
                    <p className="mt-1 text-xs text-amber-700">Chưa có đăng ký trình duyệt.</p>
                  )}
                </div>
                <Switch
                  checked={enabled}
                  disabled={disabled}
                  aria-label={`Thông báo ${channel.label}`}
                  onCheckedChange={() =>
                    isPush ? void handlePushToggle() : void save({ [channel.key]: !enabled })
                  }
                />
              </li>
            )
          })}
        </ul>
      </EditorialSection>

      <EditorialSection eyebrow="Hai." title="Giờ yên lặng" animationDelay={160}>
        <div className="flex items-start gap-4">
          <Clock3 className="mt-1 h-4 w-4 shrink-0 text-slate-500" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-600">
              Thông báo không khẩn cấp được tạm dừng trong khoảng thời gian này.
            </p>
            <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-3">
              <label className="grid gap-1.5 text-xs text-slate-500" htmlFor="quiet-hours-start">
                Từ
                <input
                  id="quiet-hours-start"
                  type="time"
                  value={prefs.quietHoursStart ?? ''}
                  onChange={(e) => save({ quietHoursStart: e.target.value || null })}
                  disabled={saving}
                  className="h-9 border-b border-slate-300 bg-transparent px-1 text-sm text-slate-900 focus:border-brand-600 focus:outline-none"
                />
              </label>
              <label className="grid gap-1.5 text-xs text-slate-500" htmlFor="quiet-hours-end">
                Đến
                <input
                  id="quiet-hours-end"
                  type="time"
                  value={prefs.quietHoursEnd ?? ''}
                  onChange={(e) => save({ quietHoursEnd: e.target.value || null })}
                  disabled={saving}
                  className="h-9 border-b border-slate-300 bg-transparent px-1 text-sm text-slate-900 focus:border-brand-600 focus:outline-none"
                />
              </label>
            </div>
          </div>
        </div>
      </EditorialSection>

      <EditorialSection eyebrow="Ba." title="Ngôn ngữ" animationDelay={220}>
        <div className="flex items-start gap-4">
          <Globe2 className="mt-1 h-4 w-4 shrink-0 text-slate-500" />
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {['vi', 'en'].map((locale) => (
              <button
                key={locale}
                type="button"
                onClick={() => save({ locale })}
                disabled={saving}
                aria-pressed={prefs.locale === locale}
                className={`border-b-2 pb-1 text-sm transition ${prefs.locale === locale ? 'border-slate-900 font-medium text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
              >
                {locale === 'vi' ? 'Tiếng Việt' : 'English'}
              </button>
            ))}
          </div>
        </div>
      </EditorialSection>

      <EditorialSection
        eyebrow="Bốn."
        title="Hoạt động gần đây"
        animationDelay={280}
        className="border-b-0"
      >
        <div className="flex items-start gap-4">
          <History className="mt-1 h-4 w-4 shrink-0 text-slate-500" />
          {logs.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có thông báo nào được ghi nhận.</p>
          ) : (
            <ul className="w-full divide-y divide-slate-200">
              {logs.slice(0, 20).map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-800">{log.eventType}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {log.channel} · {new Date(log.createdAt).toLocaleString('vi-VN')}
                    </div>
                  </div>
                  <span
                    className={`border-l-2 pl-2 text-xs font-medium ${log.status === 'sent' ? 'border-emerald-500 text-emerald-700' : log.status === 'failed' ? 'border-rose-500 text-rose-700' : log.status === 'skipped' ? 'border-slate-400 text-slate-600' : 'border-amber-500 text-amber-700'}`}
                  >
                    {log.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </EditorialSection>
    </div>
  )
}
