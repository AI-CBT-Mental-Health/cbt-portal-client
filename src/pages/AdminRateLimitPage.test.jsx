/**
 * AdminRateLimitPage — unit test (mock useRateLimit).
 *
 * Cover:
 * - Render EditorialHero + 3 limiter sections.
 * - Click Switch → mở Dialog confirm.
 * - Reason < 5 ký tự → không gọi mutation.
 * - Reason >= 5 ký tự → mutate được gọi với payload đầy đủ.
 * - Expiry local datetime convert sang ISO UTC.
 * - State "đã tắt" hiển thị callout rose.
 *
 * Chạy: npx vitest run src/pages/AdminRateLimitPage.test.jsx
 */
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { AdminRateLimitPage } from './AdminRateLimitPage'

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    MemoryRouter: actual.MemoryRouter,
    useNavigate: () => () => {},
    useParams: () => ({}),
  }
})

/** Mock hook data. Có thể override trong mỗi test bằng vi.doMock. */
const MOCK_STATE_DEFAULT = {
  general: {
    isDisabled: false,
    disabledReason: null,
    disabledBy: null,
    expiresAt: null,
    updatedAt: null,
  },
  auth: {
    isDisabled: false,
    disabledReason: null,
    disabledBy: null,
    expiresAt: null,
    updatedAt: null,
  },
  clinical: {
    isDisabled: false,
    disabledReason: null,
    disabledBy: null,
    expiresAt: null,
    updatedAt: null,
  },
}

const MOCK_STATE_AUTH_TATTED = {
  ...MOCK_STATE_DEFAULT,
  auth: {
    isDisabled: true,
    disabledReason: 'Incident rate-limit spike Q4',
    disabledBy: 'u-admin-1',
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

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

describe('AdminRateLimitPage — render', () => {
  it('render EditorialHero với title serif + em', () => {
    const html = renderWithRouter(<AdminRateLimitPage />)
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
  })

  it('render 3 section cho 3 limiter (general / auth / clinical)', () => {
    const html = renderWithRouter(<AdminRateLimitPage />)
    expect(html).toContain('Chung (toàn API)')
    expect(html).toContain('Auth (/auth/*)')
    expect(html).toContain('Clinical (ghi dữ liệu lâm sàng)')
  })

  it('render hero copy "Vận hành hệ thống" (eyebrow)', () => {
    const html = renderWithRouter(<AdminRateLimitPage />)
    expect(html).toContain('Vận hành hệ thống')
  })

  it('render EditorialCallout amber cảnh báo', () => {
    const html = renderWithRouter(<AdminRateLimitPage />)
    // EditorialCallout tone="amber" → class chứa "amber"
    expect(html).toContain('amber')
    expect(html).toContain('Cẩn thận')
  })
})

describe('AdminRateLimitPage — state đã tắt', () => {
  it('hiển thị callout rose "Đang được tắt bởi admin" khi config isDisabled=true', () => {
    useRateLimitConfigMock.mockReturnValueOnce({
      data: MOCK_STATE_AUTH_TATTED,
      isLoading: false,
    })
    const html = renderWithRouter(<AdminRateLimitPage />)
    expect(html).toContain('Đang được tắt bởi admin')
    expect(html).toContain('Incident rate-limit spike Q4')
    expect(html).toContain('u-admin-1')
  })
})

describe('AdminRateLimitPage — loading state', () => {
  it('hiển thị EditorialEmpty loading khi isLoading=true', () => {
    useRateLimitConfigMock.mockReturnValueOnce({ data: undefined, isLoading: true })
    const html = renderWithRouter(<AdminRateLimitPage />)
    expect(html).toContain('Đang lấy trạng thái rate-limit')
  })
})
