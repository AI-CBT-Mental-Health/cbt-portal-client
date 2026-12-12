import { Bell, Clock3, Globe2, Mail, MessageSquare, MonitorSmartphone } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { NotificationActivitySection } from './NotificationActivitySection'

import {
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import {
  getPreferences,
  updatePreferences,
} from '@/features/notification-preferences/data/notificationApi'
import {
  enableBrowserPush,
  disableBrowserPush,
  getCurrentSubscription,
  registerServiceWorker,
} from '@/features/notification-preferences/data/webPushService'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'
import { useAuthStore } from '@/stores/authStore'

const CHANNEL_INFO = [
  {
    key: 'inAppEnabled',
    label: 'Trong ứng dụng',
    desc: 'Thông báo trong hộp thư và biểu tượng chuông.',
    icon: Bell,
  },
  {
    key: 'emailEnabled',
    label: 'Email',
    desc: 'Gửi tới địa chỉ email trong hồ sơ của bạn.',
    icon: Mail,
  },
  {
    key: 'smsEnabled',
    label: 'SMS',
    desc: 'SMS chưa khả dụng; lựa chọn sẽ được lưu.',
    icon: MessageSquare,
  },
  {
    key: 'webPushEnabled',
    label: 'Trình duyệt',
    desc: 'Nhận thông báo khi không mở ứng dụng.',
    icon: MonitorSmartphone,
  },
]

/** Radix Select không cho `value=""`, nên "chưa đặt" dùng sentinel này. */
const NO_TIME = 'none'

/** Các mốc 30 phút trong ngày: "00:00", "00:30", ... "23:30" (khớp regex HH:MM của API). */
const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const hour = String(Math.floor(i / 2)).padStart(2, '0')
  return `${hour}:${i % 2 === 0 ? '00' : '30'}`
})

/**
 * Chọn giờ bằng shadcn `Select`. Nếu giá trị đã lưu lệch mốc 30 phút (ví dụ
 * "22:15" được đặt trước đây bằng ô nhập giờ), vẫn thêm nó vào danh sách để
 * không bị hiển thị trống.
 */
function TimeSelect({ id, value, onChange, disabled }) {
  const options =
    value && !TIME_OPTIONS.includes(value) ? [...TIME_OPTIONS, value].sort() : TIME_OPTIONS
  return (
    <Select
      value={value || NO_TIME}
      onValueChange={(next) => onChange(next === NO_TIME ? null : next)}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        className="h-11 rounded-xl border-slate-300 px-3.5 text-base focus:ring-4 focus:ring-brand-600/20 sm:text-sm"
      >
        <SelectValue placeholder="Chưa đặt" />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        <SelectItem value={NO_TIME}>Chưa đặt</SelectItem>
        {options.map((time) => (
          <SelectItem key={time} value={time}>
            {time}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

const LOCALES = [
  { value: 'vi', label: 'Tiếng Việt' },
  { value: 'en', label: 'English' },
]

export function NotificationSettingsPage() {
  const user = useAuthStore((s) => s.user)
  const [prefs, setPrefs] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const pushSupported =
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    typeof window !== 'undefined' &&
    'PushManager' in window
  const [hasPushSub, setHasPushSub] = useState(false)
  const hasLoadedRef = useRef(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const p = await getPreferences()
      setPrefs(p)
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Tải thất bại')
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
    try {
      const updated = await updatePreferences(patch)
      setPrefs(updated)
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Lưu thất bại')
    } finally {
      setSaving(false)
    }
  }

  async function handlePushToggle() {
    if (!pushSupported) {
      notify.error('Trình duyệt không hỗ trợ Web Push')
      return
    }
    try {
      if (prefs.webPushEnabled) {
        await disableBrowserPush()
        setHasPushSub(false)
        await save({ webPushEnabled: false })
      } else {
        const sub = await enableBrowserPush()
        if (!sub) {
          notify.warning('Bạn từ chối cấp quyền notification, hoặc trình duyệt từ chối.')
          return
        }
        setHasPushSub(true)
        await save({ webPushEnabled: true })
      }
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Lỗi push toggle')
    }
  }

  if (!user) {
    return (
      <p className="py-10 text-center text-sm text-slate-500" role="status">
        Vui lòng đăng nhập.
      </p>
    )
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-8 py-6 sm:py-8">
        <ClientPageHeader title="Thông báo" description="Đang tải tuỳ chọn của bạn…" />
        <div className="cbt-surface h-56 animate-pulse" aria-hidden="true" />
      </div>
    )
  }

  if (!prefs) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-8 py-6 sm:py-8">
        <ClientPageHeader title="Thông báo" description="Không tải được tuỳ chọn thông báo." />
        <div className="cbt-surface px-5 py-4 text-sm text-slate-700">
          Không tải được tuỳ chọn thông báo.{' '}
          <Button
            variant="link"
            onClick={() => void load()}
            className="h-auto p-0 font-semibold text-brand-700 underline"
          >
            Thử tải lại
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 py-6 sm:py-8">
      <ClientPageHeader
        title="Thông báo"
        description="Chọn kênh nhận tin, giờ yên lặng và ngôn ngữ. Cảnh báo khủng hoảng luôn được gửi."
      />

      <section aria-labelledby="notif-channels">
        <h2
          id="notif-channels"
          className="mb-3 px-1 text-2xl font-bold tracking-[-0.02em] text-slate-900"
        >
          Kênh nhận tin
        </h2>
        <ul
          className="cbt-surface cbt-reveal divide-y divide-slate-900/[0.06] overflow-hidden"
          role="list"
        >
          {CHANNEL_INFO.map((channel) => {
            const enabled = !!prefs[channel.key]
            const isPush = channel.key === 'webPushEnabled'
            const disabled = saving || (isPush && !pushSupported)
            const Icon = channel.icon
            return (
              <li key={channel.key} className="flex items-center gap-4 px-5 py-4 sm:px-6">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-base font-medium text-slate-900">{channel.label}</div>
                  <p className="mt-0.5 text-sm leading-snug text-slate-600">{channel.desc}</p>
                  {isPush && !pushSupported && (
                    <p className="mt-1 text-sm text-amber-800">
                      Trình duyệt không hỗ trợ Web Push.
                    </p>
                  )}
                  {isPush && pushSupported && !hasPushSub && enabled && (
                    <p className="mt-1 text-sm text-amber-800">Chưa có đăng ký trình duyệt.</p>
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
      </section>

      <section aria-labelledby="notif-quiet">
        <h2
          id="notif-quiet"
          className="mb-3 px-1 text-2xl font-bold tracking-[-0.02em] text-slate-900"
        >
          Giờ yên lặng
        </h2>
        <div className="cbt-surface cbt-reveal p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
              aria-hidden="true"
            >
              <Clock3 className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <p className="min-w-0 flex-1 pt-2 text-sm leading-snug text-slate-600">
              Email và thông báo trình duyệt không khẩn cấp được tạm dừng theo giờ Việt Nam. Hộp thư
              trong ứng dụng vẫn lưu thông báo. Nhắc lịch trước 15 phút vẫn được gửi.
            </p>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="quiet-hours-start">Từ</Label>
              <TimeSelect
                id="quiet-hours-start"
                value={prefs.quietHoursStart}
                onChange={(time) => save({ quietHoursStart: time })}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quiet-hours-end">Đến</Label>
              <TimeSelect
                id="quiet-hours-end"
                value={prefs.quietHoursEnd}
                onChange={(time) => save({ quietHoursEnd: time })}
                disabled={saving}
              />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="notif-locale">
        <h2
          id="notif-locale"
          className="mb-3 px-1 text-2xl font-bold tracking-[-0.02em] text-slate-900"
        >
          Ngôn ngữ
        </h2>
        <div className="cbt-surface cbt-reveal p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-4">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
              aria-hidden="true"
            >
              <Globe2 className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Ngôn ngữ thông báo">
              {LOCALES.map((locale) => (
                <Button
                  key={locale.value}
                  type="button"
                  variant={prefs.locale === locale.value ? 'brand' : 'outline'}
                  size="sm"
                  onClick={() => save({ locale: locale.value })}
                  disabled={saving}
                  aria-pressed={prefs.locale === locale.value}
                >
                  {locale.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <NotificationActivitySection />
    </div>
  )
}
