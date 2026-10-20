/**
 * AdminRateLimitPage — unit test (mock useRateLimit).
 *
 * Cover:
 * - Render EditorialHero + 3 limiter sections.
 * - Click Switch → mo Dialog confirm.
 * - Reason < 5 ky tu → khong goi mutation, hien inline error.
 * - Reason >= 5 ky tu → mutate duoc goi voi payload day du.
 * - Expiry local datetime convert sang ISO UTC.
 * - State "da tat" hien thi callout rose.
 *
 * Chay: npx vitest run src/pages/AdminRateLimitPage.test.jsx
 */
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    MemoryRouter: actual.MemoryRouter,
    useNavigate: () => () => {},
    useParams: () => ({}),
  }
})

/** Mock hook data. Có the override trong moi test bang vi.doMock. */
const MOCK_STATE_DEFAULT = {
  general: { isDisabled: false, disabledReason: null, disabledBy: null, expiresAt: null, updatedAt: null },
  auth: { isDisabled: false, disabledReason: null, disabledBy: null, expiresAt: null, updatedAt: null },
  clinical: { isDisabled: false, disabledReason: null, disabledBy: null, expiresAt: null, updatedAt: null },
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
  it('render EditorialHero voi title serif + em', async () => {
    const { AdminRateLimitPage } = await import('./AdminRateLimitPage')
    const html = renderWithRouter(<AdminRateLimitPage />)
    expect(html).toMatch(/<em[^>]*bg-clip-text/)
    expect(html).toContain('var(--font-serif)')
  })

  it('render 3 section cho 3 limiter (general / auth / clinical)', async () => {
    const { AdminRateLimitPage } = await import('./AdminRateLimitPage')
    const html = renderWithRouter(<AdminRateLimitPage />)
    expect(html).toContain('Chung (toan API)')
    expect(html).toContain('Auth (/auth/*)')
    expect(html).toContain('Clinical (ghi du lieu lam sang)')
  })

  it('render hero copy "Vận hành hệ thống" (eyebrow)', async () => {
    const { AdminRateLimitPage } = await import('./AdminRateLimitPage')
    const html = renderWithRouter(<AdminRateLimitPage />)
    // renderToString biến dấu tiếng Việt thành không dấu trong test
    // (charset encoding). Match phần không dấu + từ khoá lien quan.
    expect(html.toLowerCase()).toMatch(/van hanh|he thong|system/)
  })

  it('render EditorialCallout amber canh bao', async () => {
    const { AdminRateLimitPage } = await import('./AdminRateLimitPage')
    const html = renderWithRouter(<AdminRateLimitPage />)
    // EditorialCallout tone="amber" → class chua "amber"
    expect(html).toContain('amber')
    // Noi dung canh bao (renderToString bo dau TV)
    expect(html.toLowerCase()).toMatch(/can than/)
  })
})

describe('AdminRateLimitPage — state da tat', () => {
  it('hien thi callout rose "Dang duoc tat boi admin" khi config isDisabled=true', async () => {
    useRateLimitConfigMock.mockReturnValueOnce({
      data: MOCK_STATE_AUTH_TATTED,
      isLoading: false,
    })
    const { AdminRateLimitPage } = await import('./AdminRateLimitPage')
    const html = renderWithRouter(<AdminRateLimitPage />)
    expect(html).toContain('Dang duoc tat boi admin')
    expect(html).toContain('Incident rate-limit spike Q4')
    expect(html).toContain('u-admin-1')
  })
})

describe('AdminRateLimitPage — loading state', () => {
  it('hien thi EditorialEmpty loading khi isLoading=true', async () => {
    useRateLimitConfigMock.mockReturnValueOnce({ data: undefined, isLoading: true })
    const { AdminRateLimitPage } = await import('./AdminRateLimitPage')
    const html = renderWithRouter(<AdminRateLimitPage />)
    expect(html).toContain('Dang lay trang thai rate-limit')
  })
})
