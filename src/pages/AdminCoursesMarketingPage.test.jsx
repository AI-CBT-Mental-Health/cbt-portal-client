import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { AdminCoursesMarketingPage } from './AdminCoursesMarketingPage'

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    MemoryRouter: actual.MemoryRouter,
    useNavigate: () => () => {},
    useParams: () => ({}),
  }
})

/**
 * Chương trình điều trị landing (marketing) — 2 nguồn dữ liệu khác nhau:
 *  - `GET /courses` (public) trả `{ courses: [...] }`
 *  - `GET /content-admin/courses` (admin write path) trả chương trình điều trị đầy đủ.
 *
 * Trang dùng hook generic `useContentAdmin('courses')` → list đọc public
 * endpoint, write đi qua `/content-admin/courses`.
 *
 * Mock ở đây giữ **đúng tên field contract** với BE:
 * `description`, `duration`, `sessions`, `counselorId`, `outcomes` (array).
 */
const COURSES = [
  {
    id: 'lst-1',
    title: 'CBT Trầm cảm',
    subtitle: 'Chương trình 8 tuần',
    description: 'Mô tả ngắn',
    image: null,
    imagePublicId: null,
    price: 1_200_000,
    priceLabel: '1.200.000đ',
    originalPrice: '1.500.000đ',
    category: 'Trầm cảm',
    level: 'Cơ bản',
    duration: '8 tuần',
    sessions: 8,
    outcomes: ['Hiểu CBT'],
    certificate: true,
    featured: true,
    counselorId: 'demo-counselor',
  },
  {
    id: 'lst-2',
    title: 'CBT Lo âu',
    subtitle: '',
    description: '',
    image: null,
    imagePublicId: null,
    price: 0,
    priceLabel: null,
    originalPrice: null,
    category: 'Lo âu',
    level: '',
    duration: '',
    sessions: null,
    outcomes: [],
    certificate: false,
    featured: false,
    counselorId: '',
  },
]

const useContentAdminMock = vi.fn(() => ({
  useList: () => ({ data: { items: COURSES, total: COURSES.length }, isLoading: false }),
  useCreate: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdate: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRemove: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useBulkRemove: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))

vi.mock('@/features/content/data/useContentAdmin', () => ({
  useContentAdmin: (key) => useContentAdminMock(key),
}))

function renderPage() {
  return renderToString(
    <MemoryRouter>
      <AdminCoursesMarketingPage />
    </MemoryRouter>,
  )
}

describe('AdminCoursesMarketingPage — quản lý chương trình điều trị landing', () => {
  it('dùng hook generic với key "courses" (contract với BE)', () => {
    renderPage()
    expect(useContentAdminMock).toHaveBeenCalledWith('courses')
  })

  it('render danh sách chương trình điều trị với title, category, level', () => {
    const html = renderPage()
    expect(html).toContain('CBT Trầm cảm')
    expect(html).toContain('CBT Lo âu')
    expect(html).toContain('Trầm cảm')
    expect(html).toContain('Cơ bản')
  })

  it('chương trình điều trị featured hiện badge "Nổi bật"', () => {
    expect(renderPage()).toContain('Nổi bật')
  })

  it('format giá vi-VN; chương trình điều trị miễn phí hiện "Miễn phí"', () => {
    const html = renderPage()
    expect(html).toContain('1.200.000')
    expect(html).toContain('Miễn phí')
  })

  it('meta hiển thị số lượng chương trình điều trị', () => {
    expect(renderPage()).toContain('2')
  })

  it('render hero + nút thêm chương trình điều trị', () => {
    const html = renderPage()
    expect(html).toContain('Thêm chương trình điều trị')
    expect(html).toContain('Quản lý')
  })
})

describe('AdminCoursesMarketingPage — loading & empty', () => {
  it('loading state', async () => {
    vi.resetModules()
    vi.doMock('@/features/content/data/useContentAdmin', () => ({
      useContentAdmin: () => ({
        useList: () => ({ data: undefined, isLoading: true }),
        useCreate: () => ({ mutateAsync: vi.fn(), isPending: false }),
        useUpdate: () => ({ mutateAsync: vi.fn(), isPending: false }),
        useRemove: () => ({ mutateAsync: vi.fn(), isPending: false }),
        useBulkRemove: () => ({ mutateAsync: vi.fn(), isPending: false }),
      }),
    }))
    const mod = await import('./AdminCoursesMarketingPage')
    const html = renderToString(
      <MemoryRouter>
        <mod.AdminCoursesMarketingPage />
      </MemoryRouter>,
    )
    expect(html).toContain('Đang lấy chương trình điều trị')
  })

  it('empty state', async () => {
    vi.resetModules()
    vi.doMock('@/features/content/data/useContentAdmin', () => ({
      useContentAdmin: () => ({
        useList: () => ({ data: [], isLoading: false }),
        useCreate: () => ({ mutateAsync: vi.fn(), isPending: false }),
        useUpdate: () => ({ mutateAsync: vi.fn(), isPending: false }),
        useRemove: () => ({ mutateAsync: vi.fn(), isPending: false }),
        useBulkRemove: () => ({ mutateAsync: vi.fn(), isPending: false }),
      }),
    }))
    const mod = await import('./AdminCoursesMarketingPage')
    const html = renderToString(
      <MemoryRouter>
        <mod.AdminCoursesMarketingPage />
      </MemoryRouter>,
    )
    expect(html).toContain('Chưa có chương trình điều trị nào')
  })
})
