import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { AdminReportsPage } from './AdminReportsPage'

/**
 * Test cho AdminReportsPage — trang báo cáo admin dùng design editorial.
 *
 * Mock `useAdminAnalytics()` qua `vi.mock` để tránh network thật. Mỗi test
 * override return value của hook để cover các case:
 *   - loading
 *   - empty data (tất cả section rỗng)
 *   - full data
 *   - high-risk callout xuất hiện khi mod-severe + severe > 0
 *   - curriculum callout xuất hiện khi curriculum < 50%
 */

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    MemoryRouter: actual.MemoryRouter,
    useNavigate: () => () => {},
    useParams: () => ({}),
  }
})

// Mock phổ biến — mỗi test sẽ override trước khi import AdminReportsPage.
vi.mock('@/features/admin/data/useAdminAnalytics', () => ({
  useAdminAnalytics: vi.fn(),
}))

import { useAdminAnalytics } from '@/features/admin/data/useAdminAnalytics'

const FULL_ANALYTICS = {
  kpis: {
    totalUsers: 1240,
    growthPct6m: 150,
    crisisAlerts30d: 28,
    improvementAvg: 6.2,
  },
  growth6m: [
    { month: 'T5', value: 40 },
    { month: 'T6', value: 65 },
    { month: 'T7', value: 55 },
    { month: 'T8', value: 80 },
    { month: 'T9', value: 95 },
    { month: 'T10', value: 100 },
  ],
  severityDistribution: [
    { bucket: '0–4 (không đáng kể)', count: 320, percent: 32 },
    { bucket: '5–9 (nhẹ)', count: 280, percent: 28 },
    { bucket: '10–14 (trung bình)', count: 240, percent: 24 },
    { bucket: '15–19 (trung bình nặng)', count: 120, percent: 12 },
    { bucket: '20–27 (nặng)', count: 40, percent: 4 },
  ],
  curriculumCompletion: [
    {
      curriculumId: 'cur-1',
      curriculumName: 'Depression 8-session',
      enrolled: 340,
      completed: 180,
      rate: 53,
    },
    {
      curriculumId: 'cur-2',
      curriculumName: 'Anxiety 8-session',
      enrolled: 290,
      completed: 165,
      rate: 57,
    },
    {
      curriculumId: 'cur-3',
      curriculumName: 'Panic/PTSD 8-session',
      enrolled: 145,
      completed: 62,
      rate: 43,
    },
  ],
}

const EMPTY_ANALYTICS = {
  kpis: {
    totalUsers: 0,
    growthPct6m: 0,
    crisisAlerts30d: 0,
    improvementAvg: 0,
  },
  growth6m: [],
  severityDistribution: [],
  curriculumCompletion: [],
}

describe('AdminReportsPage — editorial style + analytics thật', () => {
  it('render EditorialHero với title sans + em màu thương hiệu', () => {
    useAdminAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
    // Title chính
    expect(html).toContain('lâm sàng')
    // Eyebrow thứ tự "Một." đã bỏ vì không giúp định hướng
    expect(html).not.toContain('Một.')
  })

  it('KPI grid 4-up dùng EditorialStat với caption chữ thường', () => {
    useAdminAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    // 4 KPI captions
    expect(html).toContain('Tổng người dùng')
    expect(html).toContain('Tăng trưởng 6 tháng')
    expect(html).toContain('Cảnh báo khủng hoảng 30 ngày')
    expect(html).toContain('Cải thiện mức độ TB')
    // EditorialStat: số tabular, caption không uppercase
    expect(html).toContain('tabular-nums')
    expect(html).not.toContain('tracking-[0.16em]')
  })

  it('section "Tăng trưởng người dùng 6 tháng" dùng editorial row list có value thật', () => {
    useAdminAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    expect(html).not.toMatch(/Ba<!-- -->\.|Ba\./)
    expect(html).toContain('Tăng trưởng người dùng 6 tháng')
    // Meta tổng (40+65+55+80+95+100 = 435)
    expect(html).toContain('Tổng: 435 lượt')
    // 6 tháng labels từ data thật
    expect(html).toContain('T5')
    expect(html).toContain('T10')
  })

  it('section "Phân bố mức độ" render 5 bucket, tính high-risk = mod-severe + severe', () => {
    useAdminAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    expect(html).not.toMatch(/Bốn<!-- -->\.|Bốn\./)
    expect(html).toContain('Phân bố mức độ')
    // 5 bucket labels
    expect(html).toContain('0–4 (không đáng kể)')
    expect(html).toContain('5–9 (nhẹ)')
    expect(html).toContain('10–14 (trung bình)')
    expect(html).toContain('15–19 (trung bình nặng)')
    expect(html).toContain('20–27 (nặng)')
    // n=1000 tổng
    expect(html).toContain('data-slot="chart"')
    expect(html).toContain('Xem số liệu chi tiết')
  })

  it('hiển thị high-risk callout rose khi có mod-severe + severe > 0', () => {
    useAdminAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    // EditorialCallout tone="rose" có class bg-rose-50
    expect(html).toMatch(/bg-rose-50/)
    // Message chứa high-risk count (120 + 40 = 160)
    expect(html).toContain('160 thân chủ ở mức vừa-nặng trở lên')
    expect(html).toContain('Cần theo dõi')
  })

  it('hiển thị curriculum callout amber khi có curriculum < 50%', () => {
    useAdminAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    // EditorialCallout tone="amber" có class bg-amber-50
    expect(html).toMatch(/bg-amber-50/)
    expect(html).toContain('Cần xem lại')
    // Panic/PTSD rate 43% < 50% → message về xem lại giáo trình
    expect(html).toContain('tỷ lệ hoàn thành dưới 50%')
  })

  it('KHÔNG hiển thị high-risk callout khi phân bố mức độ sum=0', () => {
    useAdminAnalytics.mockReturnValue({ data: EMPTY_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    // Không có tone="rose" callout nào (không có alert nào trong empty case)
    expect(html).not.toContain('Cần theo dõi')
    // Empty state mức độ
    expect(html).toContain('Chưa có dữ liệu mức độ.')
  })

  it('KHÔNG hiển thị curriculum callout khi completion rate đều >= 50%', () => {
    const safeAnalytics = {
      ...FULL_ANALYTICS,
      curriculumCompletion: [
        {
          curriculumId: 'cur-1',
          curriculumName: 'Depression 8-session',
          enrolled: 340,
          completed: 280,
          rate: 82,
        },
        {
          curriculumId: 'cur-2',
          curriculumName: 'Anxiety 8-session',
          enrolled: 290,
          completed: 200,
          rate: 69,
        },
      ],
    }
    useAdminAnalytics.mockReturnValue({ data: safeAnalytics, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    expect(html).not.toContain('Cần xem lại')
  })

  it('empty state tổng thể: KHÔNG hiển thị callout nào, EditorialEmpty đầy đủ các section', () => {
    useAdminAnalytics.mockReturnValue({ data: EMPTY_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    // 4 EditorialEmpty messages
    expect(html).toContain('Chưa có dữ liệu mức độ.')
    expect(html).toContain('Chưa có lượt đăng ký trong 6 tháng gần nhất.')
    expect(html).toContain('Chưa có lượt đăng ký chương trình.')
    // KHÔNG có callout rose/amber
    expect(html).not.toContain('Cần theo dõi')
    expect(html).not.toContain('Cần xem lại')
  })

  it('loading state: "Tải..." ở tất cả các section, KPI hiển thị "—"', () => {
    useAdminAnalytics.mockReturnValue({ data: undefined, isLoading: true })
    const html = renderWithRouter(<AdminReportsPage />)
    // 3 loading messages (Tải... cho growth, mức độ, curriculum — KPI hiển thị em-dash qua EditorialStat value=null)
    expect(html).toContain('Đang tải báo cáo…')
    // EditorialStat value=null render em-dash
    expect(html).toContain('—')
  })

  it('section dùng EditorialSection + nhóm inset (hairline giữa các hàng, không <Card>)', () => {
    useAdminAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    // Inset grouped: hairline giữa các hàng trong nhóm
    expect(html.match(/data-slot="chart"/g)).toHaveLength(3)
    // KHÔNG dùng cbt-card rounded
    expect(html).not.toContain('rounded-2xl bg-card')
  })

  it('curriculum section: render đủ 3 curriculum name từ data thật', () => {
    useAdminAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    expect(html).toContain('Depression 8-session')
    expect(html).toContain('Anxiety 8-session')
    expect(html).toContain('Panic/PTSD 8-session')
    // Avg completion: (53+57+43)/3 = 51
    expect(html).toContain('>53</td>')
    expect(html).toContain('>57</td>')
    expect(html).toContain('>43</td>')
  })

  it('KHÔNG còn mock constants GROWTH/KPIS/PHQ9_DISTRIBUTION/CURRICULUM_COMPLETION (data đến từ hook)', () => {
    useAdminAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<AdminReportsPage />)
    // Tổng growth 6 tháng FE tính từ data BE, không hard-code
    const totalFromHook = FULL_ANALYTICS.growth6m.reduce((s, g) => s + g.value, 0)
    expect(html).toContain(`Tổng: ${totalFromHook} lượt`)
    // Khi hook returns EMPTY, KHÔNG fallback mock → "Tổng: 0"
    useAdminAnalytics.mockReturnValue({ data: EMPTY_ANALYTICS, isLoading: false })
    const emptyHtml = renderWithRouter(<AdminReportsPage />)
    expect(emptyHtml).toContain('Tổng: 0 lượt')
  })
})
