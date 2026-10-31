/**
 * AdminRateLimitPage — unit test (mock useRateLimit).
 *
 * Cover:
 * - Render hero + 4 limiter sections, mặc định tất cả "Đang tắt".
 * - State "đang bật" hiển thị lý do, người bật, giờ tự tắt.
 * - Loading state.
 *
 * Chạy: npx vitest run src/pages/AdminRateLimitPage.test.jsx
 */
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { AdminRateLimitPage } from './AdminRateLimitPage'

const OFF = {
  isEnabled: false,
  reason: null,
  changedBy: null,
  expiresAt: null,
  updatedAt: null,
}

const MOCK_STATE_DEFAULT = { general: OFF, auth: OFF, clinical: OFF, chat: OFF }

const MOCK_STATE_AUTH_ON = {
  ...MOCK_STATE_DEFAULT,
  auth: {
    isEnabled: true,
    reason: 'Đang bị dò mật khẩu',
    changedBy: 'u-admin-1',
    expiresAt: Date.now() + 5 * 60 * 1000,
    updatedAt: Date.now(),
  },
}

const useRateLimitConfigMock = vi.fn(() => ({
  data: MOCK_STATE_DEFAULT,
  isLoading: false,
}))
const useToggleRateLimitMock = vi.fn(() => ({
  mutateAsync: vi.fn(async () => ({})),
  isPending: false,
}))

vi.mock('@/features/admin/data/useRateLimit', () => ({
  useRateLimitConfig: () => useRateLimitConfigMock(),
  useToggleRateLimit: () => useToggleRateLimitMock(),
}))

vi.mock('@/components/ui/notify', () => ({
  notify: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

function renderPage() {
  return renderToString(
    <MemoryRouter>
      <AdminRateLimitPage />
    </MemoryRouter>,
  )
}

const countOf = (html, text) => html.split(text).length - 1

describe('AdminRateLimitPage — mặc định tắt', () => {
  it('render 4 section (general / auth / clinical / chat)', () => {
    const html = renderPage()
    expect(html).toContain('Chung (toàn API)')
    expect(html).toContain('Đăng nhập (/auth/*)')
    expect(html).toContain('Dữ liệu lâm sàng')
    expect(html).toContain('Chat realtime')
  })

  it('cả 4 limiter hiển thị "Đang tắt", không có switch nào checked', () => {
    const html = renderPage()
    expect(countOf(html, 'Đang tắt')).toBe(4)
    expect(html).not.toContain('ĐANG BẬT')
    expect(html).not.toMatch(/aria-checked="true"/)
  })

  it('hero nói rõ mặc định tắt', () => {
    expect(renderPage()).toContain('Mặc định tất cả đang tắt')
  })

  it('data rỗng (BE chưa có key) vẫn coi là tắt', () => {
    useRateLimitConfigMock.mockReturnValueOnce({ data: {}, isLoading: false })
    expect(countOf(renderPage(), 'Đang tắt')).toBe(4)
  })
})

describe('AdminRateLimitPage — đang bật', () => {
  it('hiển thị lý do, người bật và giờ tự tắt', () => {
    useRateLimitConfigMock.mockReturnValueOnce({ data: MOCK_STATE_AUTH_ON, isLoading: false })
    const html = renderPage()
    expect(html).toContain('ĐANG BẬT')
    expect(html).toContain('Admin đang bật limiter này.')
    expect(html).toContain('Đang bị dò mật khẩu')
    expect(html).toContain('u-admin-1')
    expect(html).toContain('Tự tắt lúc:')
    expect(countOf(html, 'Đang tắt')).toBe(3)
  })
})

describe('AdminRateLimitPage — loading state', () => {
  it('hiển thị EditorialEmpty loading khi isLoading=true', () => {
    useRateLimitConfigMock.mockReturnValueOnce({ data: undefined, isLoading: true })
    expect(renderPage()).toContain('Đang lấy trạng thái rate-limit')
  })
})
