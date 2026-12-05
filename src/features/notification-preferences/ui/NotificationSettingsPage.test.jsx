import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { notify } from '@/components/ui/notify'

import { NotificationSettingsPage } from './NotificationSettingsPage'

vi.mock('@/components/ui/notify', () => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    promise: vi.fn(),
    dismiss: vi.fn(),
  },
}))

vi.mock('@/stores/authStore', () => {
  // Object bất biến: `useAuthStore` trả về user mới mỗi lần sẽ khiến effect
  // trong NotificationSettingsPage chạy lại vô hạn.
  const user = { id: 'u-1' }
  return { useAuthStore: (select) => select({ user }) }
})

const getPreferences = vi.fn()
const updatePreferences = vi.fn()
const getNotificationLogs = vi.fn()

vi.mock('@/features/notification-preferences/data/notificationApi', () => ({
  getPreferences: (...args) => getPreferences(...args),
  updatePreferences: (...args) => updatePreferences(...args),
  getNotificationLogs: (...args) => getNotificationLogs(...args),
}))

const enableBrowserPush = vi.fn()
const disableBrowserPush = vi.fn()
const getCurrentSubscription = vi.fn()
const registerServiceWorker = vi.fn()

vi.mock('@/features/notification-preferences/data/webPushService', () => ({
  enableBrowserPush: (...args) => enableBrowserPush(...args),
  disableBrowserPush: (...args) => disableBrowserPush(...args),
  getCurrentSubscription: (...args) => getCurrentSubscription(...args),
  registerServiceWorker: (...args) => registerServiceWorker(...args),
}))

const PREFS = {
  id: 'p-1',
  userId: 'u-1',
  inAppEnabled: true,
  emailEnabled: true,
  smsEnabled: false,
  webPushEnabled: false,
  quietHoursStart: null,
  quietHoursEnd: null,
  locale: 'vi',
}

beforeEach(() => {
  vi.clearAllMocks()
  getPreferences.mockResolvedValue(PREFS)
  updatePreferences.mockResolvedValue(PREFS)
  getNotificationLogs.mockResolvedValue({ logs: [] })
  registerServiceWorker.mockResolvedValue(null)
  getCurrentSubscription.mockResolvedValue(null)
})

describe('NotificationSettingsPage — thông báo qua toast SweetAlert2', () => {
  it('báo lỗi tải tuỳ chọn qua toast và vẫn cho tải lại được', async () => {
    getPreferences.mockRejectedValueOnce(new Error('Máy chủ tạm thời không phản hồi'))
    render(<NotificationSettingsPage />)

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Máy chủ tạm thời không phản hồi/)
    // Không còn khối báo lỗi tự dựng trong trang.
    expect(screen.queryByRole('alert')).toBeNull()
    // Vẫn giữ nút thử tải lại để người dùng có lối thoát.
    expect(screen.getByRole('button', { name: /Thử tải lại/i })).toBeInTheDocument()
  })

  it('báo lỗi lưu tuỳ chọn qua toast khi bật kênh thất bại', async () => {
    updatePreferences.mockRejectedValueOnce(new Error('Không lưu được cài đặt'))
    render(<NotificationSettingsPage />)

    await screen.findByRole('switch', { name: /Thông báo SMS/i })
    screen.getByRole('switch', { name: /Thông báo SMS/i }).click()

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không lưu được cài đặt/)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('báo lỗi đăng ký Web Push qua toast khi người dùng từ chối quyền', async () => {
    // jsdom không có `PushManager` → phải giả lập để switch Web Push bật được.
    Object.defineProperty(window, 'PushManager', { configurable: true, value: class {} })
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register: vi.fn(), ready: Promise.resolve({}), controller: null },
    })
    enableBrowserPush.mockResolvedValueOnce(null)
    render(<NotificationSettingsPage />)

    await screen.findByRole('switch', { name: /Thông báo Trình duyệt/i })
    const pushSwitch = screen.getByRole('switch', { name: /Thông báo Trình duyệt/i })
    await waitFor(() => expect(pushSwitch).not.toBeDisabled())
    pushSwitch.click()

    await waitFor(() => expect(notify.warning).toHaveBeenCalledTimes(1))
    expect(notify.warning.mock.calls[0][0]).toMatch(/quyền notification/i)
    expect(notify.error).not.toHaveBeenCalled()
  })

  it('giữ cảnh báo Web Push không được hỗ trợ trong trang (không phải lỗi mạng)', async () => {
    // jsdom không có `PushManager` → trình duyệt không hỗ trợ Web Push.
    delete window.PushManager
    render(<NotificationSettingsPage />)

    await screen.findByRole('switch', { name: /Thông báo Trình duyệt/i })
    expect(screen.getByText(/Trình duyệt không hỗ trợ Web Push/i)).toBeInTheDocument()
    expect(notify.error).not.toHaveBeenCalled()
  })
})
