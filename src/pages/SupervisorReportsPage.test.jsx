import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { SupervisorReportsPage } from './SupervisorReportsPage'

/**
 * Test cho SupervisorReportsPage — trang báo cáo supervisor dùng design editorial.
 *
 * Mock `useSupervisorAnalytics()` qua `vi.mock` để tránh network thật. Mỗi test
 * override return value của hook để cover các case:
 *   - loading
 *   - empty data (tất cả section rỗng)
 *   - full data
 *
 * Quan trọng: file này kiểm tra rằng KHÔNG còn mock constants
 * `WEEKLY / KPIS / PHQ9_DISTRIBUTION / CURRICULUM_OUTCOMES` — data phải đến từ hook.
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

// Mock hook mới — mỗi test override trước khi render.
vi.mock('@/features/admin/data/useSupervisorAnalytics', () => ({
  useSupervisorAnalytics: vi.fn(),
}))

import { useSupervisorAnalytics } from '@/features/admin/data/useSupervisorAnalytics'

/** Payload full — match shape mở rộng từ BE `GET /admin/reports/analytics`. */
const FULL_ANALYTICS = {
  kpis: {
    // Admin cũ (giữ để BE không break AdminReportsPage)
    totalUsers: 1240,
    growthPct6m: 150,
    crisisAlerts30d: 28,
    phq9ImprovementAvg: 6.2,
    // Supervisor thêm
    totalSessions30d: 32,
    avgSessionDurationMin: 48,
    homeworkCompletionPct: 92,
    phq9ImprovementPct: 42,
  },
  // weeklySessions: 7 entry T2-CN, tổng = 60+80+45+70+90+55+30 = 430
  weeklySessions: [
    { day: 'T2', label: 'T2', value: 60 },
    { day: 'T3', label: 'T3', value: 80 },
    { day: 'T4', label: 'T4', value: 45 },
    { day: 'T5', label: 'T5', value: 70 },
    { day: 'T6', label: 'T6', value: 90 },
    { day: 'T7', label: 'T7', value: 55 },
    { day: 'CN', label: 'CN', value: 30 },
  ],
  phq9Distribution: [
    { bucket: '0–4 (không đáng kể)', count: 8, percent: 18 },
    { bucket: '5–9 (nhẹ)', count: 14, percent: 32 },
    { bucket: '10–14 (trung bình)', count: 12, percent: 27 },
    { bucket: '15–19 (trung bình nặng)', count: 7, percent: 16 },
    { bucket: '20–27 (nặng)', count: 3, percent: 7 },
  ],
  curriculumCompletion: [
    {
      curriculumId: 'curriculum-depression-001',
      curriculumName: 'Brief CBT — Trầm cảm',
      enrolled: 18,
      completed: 12,
      rate: 67,
      avgImprovement: 52,
    },
    {
      curriculumId: 'curriculum-anxiety-001',
      curriculumName: 'Brief CBT — Lo âu',
      enrolled: 14,
      completed: 9,
      rate: 64,
      avgImprovement: 47,
    },
    {
      curriculumId: 'curriculum-panic-ptsd-001',
      curriculumName: 'Brief CBT — Panic/PTSD',
      enrolled: 6,
      completed: 3,
      rate: 50,
      avgImprovement: 38,
    },
    {
      curriculumId: 'curriculum-empty-001',
      curriculumName: 'Chưa có lượt ghi danh',
      enrolled: 0,
      completed: 0,
      rate: 0,
      avgImprovement: 0,
    },
  ],
}

const EMPTY_ANALYTICS = {
  kpis: {
    totalUsers: 0,
    growthPct6m: 0,
    crisisAlerts30d: 0,
    phq9ImprovementAvg: 0,
    totalSessions30d: 0,
    avgSessionDurationMin: 0,
    homeworkCompletionPct: 0,
    phq9ImprovementPct: 0,
  },
  weeklySessions: [],
  phq9Distribution: [],
  curriculumCompletion: [],
}

describe('SupervisorReportsPage — editorial style + analytics thật', () => {
  it('render EditorialHero với title sans + em màu thương hiệu', () => {
    useSupervisorAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<SupervisorReportsPage />)
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
    expect(html).toContain('lâm sàng')
    expect(html).toContain('Báo cáo')
  })

  it('KPI grid 4-up dùng EditorialStat với caption từ data thật', () => {
    useSupervisorAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<SupervisorReportsPage />)
    // 4 KPI captions supervisor-specific
    expect(html).toContain('Tổng phiên')
    expect(html).toContain('Thời lượng TB')
    expect(html).toContain('Hoàn thành bài tập')
    expect(html).toContain('PHQ-9 cải thiện TB')
    // EditorialStat: số tabular, caption không uppercase
    expect(html).toContain('tabular-nums')
    expect(html).not.toContain('tracking-[0.16em]')
  })

  it('KPI hiển thị value thật + suffix " phút" / "%"', () => {
    useSupervisorAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<SupervisorReportsPage />)
    // avgSessionDurationMin = 48 → suffix " phút"
    expect(html).toContain(' phút')
    // homeworkCompletionPct = 92 → suffix "%"
    expect(html).toMatch(/>92<[^>]*>(\s*<[^>]*>\s*)?%/)
    // phq9ImprovementPct = 42 → suffix "%"
    expect(html).toMatch(/>42<[^>]*>(\s*<[^>]*>\s*)?%/)
    // totalSessions30d = 32, KHÔNG có suffix
    expect(html).toMatch(/>32</)
  })

  it('section "Sessions tuần" render 7 ngày T2-CN với value thật + meta tổng', () => {
    useSupervisorAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<SupervisorReportsPage />)
    // Eyebrow thứ tự "Hai." đã bỏ
    expect(html).not.toMatch(/Hai<!-- -->\.|Hai\./)
    // Tổng 7 ngày: 60+80+45+70+90+55+30 = 430
    expect(html).toContain('Tổng: 430 phiên')
    // 7 day labels
    expect(html).toContain('T2')
    expect(html).toContain('CN')
  })

  it('section "PHQ-9 Distribution" render 5 bucket với count + percent', () => {
    useSupervisorAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<SupervisorReportsPage />)
    expect(html).not.toMatch(/Ba<!-- -->\.|Ba\./)
    // Tổng client: 8+14+12+7+3 = 44
    expect(html).toContain('Phân bố PHQ-9 (44 KH)')
    // 5 bucket labels — match bucket string + count liền sau
    expect(html).toContain('0–4 (không đáng kể)')
    expect(html).toContain('5–9 (nhẹ)')
    expect(html).toContain('10–14 (trung bình)')
    expect(html).toContain('15–19 (trung bình nặng)')
    expect(html).toContain('20–27 (nặng)')
    // Count + percent từng bucket — count nằm trong span rồi % ở span nested
    expect(html).toMatch(/>8<[\s\S]{0,200}>18<!--\s*-->%</)
    expect(html).toMatch(/>3<[\s\S]{0,200}>7<!--\s*-->%</)
  })

  it('section "Hiệu quả theo curriculum" render đủ 3 curriculum + avgImprovement', () => {
    useSupervisorAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<SupervisorReportsPage />)
    expect(html).not.toMatch(/Bốn<!-- -->\.|Bốn\./)
    // 3 curriculum names
    expect(html).toContain('Brief CBT — Trầm cảm')
    expect(html).toContain('Brief CBT — Lo âu')
    expect(html).toContain('Brief CBT — Panic/PTSD')
    expect(html).toContain('Chưa có lượt ghi danh')
    expect(html).not.toContain('0/0 (NaN%)')
    expect(html).toContain('(<!-- -->0<!-- -->%)')
    // Badge completion ratio hiển thị (12/18 (67%)) — React render text node
    // cách nhau bằng comment marker `<!-- -->`, nên match theo pattern linh hoạt.
    expect(html).toMatch(/12<!--\s*-->\/<!--\s*-->18/)
    expect(html).toContain('67%')
    // PHQ-9 improvement hiển thị (52, 47, 38)
    expect(html).toContain('52')
    expect(html).toContain('47')
    expect(html).toContain('38')
  })

  it('empty state: KHÔNG hiển thị callout nào, EditorialEmpty đầy đủ các section', () => {
    useSupervisorAnalytics.mockReturnValue({ data: EMPTY_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<SupervisorReportsPage />)
    // Empty messages
    expect(html).toContain('Chưa có phiên nào trong tuần này')
    expect(html).toContain('Chưa có dữ liệu PHQ-9')
    expect(html).toContain('Chưa có chương trình giảng dạy nào được gán cho bệnh nhân')
  })

  it('loading state: "Tải..." ở các section có data, KPI hiển thị "—"', () => {
    useSupervisorAnalytics.mockReturnValue({ data: undefined, isLoading: true })
    const html = renderWithRouter(<SupervisorReportsPage />)
    expect(html.match(/Tải\.\.\./g)?.length ?? 0).toBeGreaterThanOrEqual(3)
    expect(html).toContain('—')
  })

  it('section dùng EditorialSection + nhóm inset (hairline giữa các hàng, không <Card>)', () => {
    useSupervisorAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<SupervisorReportsPage />)
    expect(html).toContain('divide-slate-900/[0.06]')
    expect(html).not.toContain('rounded-2xl bg-card')
  })

  it('KHÔNG còn mock constants WEEKLY/KPIS/PHQ9_DISTRIBUTION/CURRICULUM_OUTCOMES (data đến từ hook)', () => {
    useSupervisorAnalytics.mockReturnValue({ data: FULL_ANALYTICS, isLoading: false })
    const html = renderWithRouter(<SupervisorReportsPage />)
    // Tổng weeklySessions FE tính từ data hook, không hard-code
    const totalFromHook = FULL_ANALYTICS.weeklySessions.reduce((s, d) => s + d.value, 0)
    expect(html).toContain(`Tổng: ${totalFromHook} phiên`)
    // Khi hook EMPTY, KHÔNG fallback mock → "Tổng: 0"
    useSupervisorAnalytics.mockReturnValue({ data: EMPTY_ANALYTICS, isLoading: false })
    const emptyHtml = renderWithRouter(<SupervisorReportsPage />)
    expect(emptyHtml).toContain('Tổng: 0 phiên')
  })
})
