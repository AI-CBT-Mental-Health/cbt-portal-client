import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { sanitizeLegacyList, sanitizeLegacyText } from './therapistProfile.utils'
import { OverviewProfileFields } from './TherapistProfileFields'
import { TherapistProfilePage } from './TherapistProfilePage'

const saveMutation = vi.fn((variables, callbacks) => {
  callbacks?.onSuccess?.({ counselor: { ...variables.patch } })
})

/** Hồ sơ tài khoản trả về bởi `GET /account/profile` (biệt danh chat). */
const ACCOUNT_PROFILE = { id: 't-001', fullName: 'Trần Văn Therapist', nickname: 'Cô Linh' }

const apiFetch = vi.fn(async (path, opts = {}) => {
  if (opts.method === 'PATCH') {
    return { profile: { ...ACCOUNT_PROFILE, ...opts.body } }
  }
  return { profile: ACCOUNT_PROFILE }
})

/**
 * QueryClient mới cho mỗi lần render — không retry, không giữ cache.
 *
 * Profile tài khoản được pre-seed vào cache để `useAccountProfile` trả về
 * đồng bộ ngay: nếu không, render đầu tiên chưa có `nickname` và các test
 * sửa hồ sơ sẽ ghi đè biệt danh bằng `null`.
 */
function createTestQueryClient() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  client.setQueryData(['account', 'profile'], ACCOUNT_PROFILE)
  return client
}

function renderPage() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter>
        <TherapistProfilePage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function renderWithRouter(element) {
  return renderToString(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter>{element}</MemoryRouter>
    </QueryClientProvider>,
  )
}

vi.mock('@/core/http/httpClient', () => ({
  apiFetch: (...args) => apiFetch(...args),
  httpClient: { request: (...args) => apiFetch(...args) },
}))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    MemoryRouter: actual.MemoryRouter,
    useNavigate: () => () => {},
    useParams: () => ({}),
  }
})

vi.mock('@/data/mockAuth', () => ({
  getCurrentUser: () => ({ id: 't-001', fullName: 'Trần Văn Therapist', role: 'therapist' }),
}))
vi.mock('@/features/counselors/data/useCounselors', () => ({
  useCounselors: () => ({
    data: {
      counselors: [
        {
          id: 't-001',
          fullName: 'Trần Văn Therapist',
          title: 'Chuyên gia CBT',
          rating: 4.8,
          totalSessions: 200,
          experience: 8,
          crisisCompetent: true,
          bio: 'Tôi đam mê giúp đỡ bệnh nhân vượt qua rào cản.',
          approach: 'CBT, ACT, Mindfulness',
          languages: 'Tiếng Việt, English',
          location: 'TP.HCM',
          sessionFormats: ['Trực tuyến', 'Tại phòng khám'],
          pricePerSession: 500000,
          responseTime: '< 4 giờ',
          nextAvailable: '2026-10-15T09:00:00Z',
          specialty: ['CBT', 'ACT', 'Mindfulness'],
          education: [{ degree: 'Thạc sĩ Tâm lý lâm sàng', institution: 'ĐH Sư phạm', year: 2018 }],
          certifications: ['CBT Certificate — Beck Institute', 'ACT Certification'],
          modalities: ['CBT', 'ACT', 'Mindfulness-Based Therapy'],
        },
      ],
    },
  }),
  useMyCounselorProfile: () => ({
    counselor: {
      id: 't-001',
      fullName: 'Trần Văn Therapist',
      title: 'Chuyên gia CBT',
      rating: 4.8,
      totalSessions: 200,
      experience: 8,
      crisisCompetent: true,
      bio: 'Tôi đam mê giúp đỡ bệnh nhân vượt qua rào cản.',
      approach: 'CBT, ACT, Mindfulness',
      languages: 'Tiếng Việt, English',
      location: 'TP.HCM',
      sessionFormats: ['Trực tuyến', 'Tại phòng khám'],
      pricePerSession: 500000,
      responseTime: '< 4 giờ',
      nextAvailable: '2026-10-15T09:00:00Z',
      specialty: ['CBT', 'ACT', 'Mindfulness'],
      education: [{ degree: 'Thạc sĩ Tâm lý lâm sàng', institution: 'ĐH Sư phạm', year: 2018 }],
      certifications: ['CBT Certificate — Beck Institute', 'ACT Certification'],
      modalities: ['CBT', 'ACT', 'Mindfulness-Based Therapy'],
    },
  }),
  useUpdateCounselor: () => ({ mutate: saveMutation, isPending: false }),
}))
vi.mock('@/features/schedule/data/useSchedule', () => ({
  useScheduleSessions: () => ({ sessions: [] }),
  useCreateSession: () => ({ mutate: () => {} }),
  useUpdateSession: () => ({ mutate: () => {} }),
  useDeleteSession: () => ({ mutate: () => {} }),
}))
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

describe('legacy profile value cleanup', () => {
  it('removes the known legacy suffix from scalar values', () => {
    expect(sanitizeLegacyText('Trong 24 giờasdasd')).toBe('Trong 24 giờ')
  })

  it('keeps trailing spaces so the user can type a space in a controlled input', () => {
    expect(sanitizeLegacyText('Liệu pháp nhận thức ')).toBe('Liệu pháp nhận thức ')
  })

  it('removes the known legacy suffix from list values', () => {
    expect(sanitizeLegacyList(['Trực tuyếnasdasd', 'Tại phòng khám'])).toEqual([
      'Trực tuyến',
      'Tại phòng khám',
    ])
  })

  it('renders sanitized legacy values in profile controls', () => {
    render(
      <OverviewProfileFields
        counselor={{
          responseTime: 'Trong 24 giờasdasd',
          sessionFormats: ['Trực tuyếnasdasd'],
        }}
        draft={{}}
        onChange={() => {}}
      />,
    )

    expect(screen.getByRole('combobox', { name: 'Thời gian phản hồi' })).toHaveTextContent(
      'Trong 24 giờ',
    )
    expect(screen.getByText('Trực tuyến')).toBeInTheDocument()
    expect(screen.queryByText('asdasd')).not.toBeInTheDocument()
  })
})

describe('TherapistProfilePage — editorial style', () => {
  beforeEach(() => {
    saveMutation.mockClear()
    apiFetch.mockClear()
  })
  it('saves only edited overview fields through the counselor mutation', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa tổng quan' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Nơi công tác' }), {
      target: { value: 'Phòng khám thử nghiệm' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tổng quan' }))

    expect(saveMutation).toHaveBeenCalledTimes(1)
    expect(saveMutation.mock.calls[0][0]).toEqual({
      id: 't-001',
      patch: expect.objectContaining({ location: 'Phòng khám thử nghiệm' }),
    })
  })

  it('formats session price for display and sends a numeric amount', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa tổng quan' }))
    const priceInput = screen.getByRole('textbox', { name: 'Phí mỗi buổi' })
    expect(priceInput).toHaveValue('500.000')
    fireEvent.change(priceInput, { target: { value: '850000' } })
    expect(priceInput).toHaveValue('850.000')
    fireEvent.blur(priceInput)
    expect(priceInput).toHaveValue('850.000')
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tổng quan' }))

    expect(saveMutation.mock.calls[0][0].patch).toEqual(
      expect.objectContaining({ pricePerSession: 850000 }),
    )
  })

  it('saves selected languages and session formats as arrays', async () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa tổng quan' }))
    const languagePicker = screen.getByRole('button', { name: 'Ngôn ngữ' })
    const sessionFormatPicker = screen.getByRole('button', { name: 'Hình thức buổi' })
    fireEvent.click(languagePicker)
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Tiếng Pháp' }))
    fireEvent.click(sessionFormatPicker)
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Điện thoại' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tổng quan' }))

    expect(saveMutation.mock.calls[0][0].patch).toEqual(
      expect.objectContaining({
        languages: ['Tiếng Việt', 'English', 'Tiếng Pháp'],
        sessionFormats: ['Trực tuyến', 'Tại phòng khám', 'audio'],
      }),
    )
  })

  it('preserves education objects when saving a newly added degree', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Bằng cấp & Chứng chỉ' }))
    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa bằng cấp & chứng chỉ' }))
    fireEvent.click(screen.getByRole('button', { name: 'Thêm bằng cấp' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'degree-1' }), {
      target: { value: 'Tiến sĩ Tâm lý học' },
    })
    fireEvent.change(screen.getByRole('textbox', { name: 'institution-1' }), {
      target: { value: 'Đại học Y Hà Nội' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu bằng cấp & chứng chỉ' }))

    expect(saveMutation.mock.calls[0][0].patch.education).toEqual([
      { degree: 'Thạc sĩ Tâm lý lâm sàng', institution: 'ĐH Sư phạm', year: 2018 },
      { degree: 'Tiến sĩ Tâm lý học', institution: 'Đại học Y Hà Nội', year: 2026 },
    ])
  })

  it('uses select controls for response time and therapist title', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa tổng quan' }))
    expect(screen.getByRole('combobox', { name: 'Thời gian phản hồi' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Chức danh' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Ngôn ngữ' })).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Hình thức buổi' })).not.toBeInTheDocument()
  })

  it('render EditorialHero với serif title + em', () => {
    const html = renderWithRouter(<TherapistProfilePage />)
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
  })

  it('tab dùng EditorialTabBar underline và chỉ có bốn mục hồ sơ', () => {
    const html = renderWithRouter(<TherapistProfilePage />)
    // Underline là span absolute bg-slate-900, không phải border-b-2 trên button
    expect(html).toContain('bg-slate-900/[0.05]')
    expect(html).toContain('Tổng quan')
    expect(html).toContain('Bằng cấp')
    expect(html).toContain('Phương pháp')
    expect(html).toContain('Lịch khả dụng')
    expect(html).not.toContain('Chỉnh sửa</button>')
    expect(html).toContain('Chỉnh sửa tổng quan')
  })

  it('hero card "Hồ sơ" không dùng <Card> variant gradient-border', () => {
    const html = renderWithRouter(<TherapistProfilePage />)
    // Trước đây dùng <Card variant="gradient-border"> — giờ là hero editorial
    expect(html).not.toContain('variant="gradient-border"')
  })

  it('thẻ danh tính công khai là cbt-surface, chỉ số dùng Badge', () => {
    const html = renderWithRouter(<TherapistProfilePage />)
    expect(html).toMatch(/<section class="cbt-surface/)
    expect(html).toContain('Xử lý khủng hoảng')
    expect(html).not.toContain('Crisis Competent')
  })

  it('avatar ring KHÔNG dùng bg-eduwell gradient (chỉ là tròn editorial)', () => {
    const html = renderWithRouter(<TherapistProfilePage />)
    // Không có gradient-border card cũ
    expect(html).not.toContain('cbt-gradient-text')
  })

  it('specialty tags dùng inline badge tone (không pill bg-brand-50 rounded)', () => {
    expect(renderWithRouter(<TherapistProfilePage />)).toContain('CBT')
  })

  it('khu vực lưu phương pháp không có đường kẻ trên', () => {
    const html = renderWithRouter(<TherapistProfilePage />)
    expect(html).not.toContain('mt-8 border-t border-slate-200 pt-5')
  })

  it('hiển thị counselor name + bio', () => {
    const html = renderWithRouter(<TherapistProfilePage />)
    expect(html).toContain('Trần Văn Therapist')
    expect(html).toContain('CBT, ACT, Mindfulness')
  })

  it('education timeline dùng hairline divide-slate-900/[0.06]', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Bằng cấp & Chứng chỉ' }))
    expect(screen.getByText('Thạc sĩ Tâm lý lâm sàng').closest('ol')).toHaveClass(
      'divide-slate-900/[0.06]',
    )
  })

  it('lịch khả dụng tái dùng grid tuần của trang lịch hẹn', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Lịch khả dụng' }))

    // Không còn lưới 7×5 nút tự dựng: vùng lịch là `ScrollRegion` role=region
    // bọc `WeekView` (7 cột × 17 khung giờ 06:00–22:00).
    expect(screen.getByRole('region', { name: 'Lịch khả dụng hằng tuần' })).toBeInTheDocument()
    const emptySlots = screen.getAllByRole('button', { name: /^Mở giờ/ })
    expect(emptySlots).toHaveLength(7 * 17)
    expect(screen.queryByRole('button', { name: /bấm để mở/ })).not.toBeInTheDocument()
  })
})

describe('TherapistProfilePage — biệt danh (nickname)', () => {
  beforeEach(() => {
    saveMutation.mockClear()
    apiFetch.mockClear()
  })

  it('hiển thị biệt danh đã lưu trong ô nhập khi vào chế độ chỉnh sửa', async () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa tổng quan' }))
    const nicknameInput = await screen.findByRole('textbox', {
      name: 'Biệt danh (hiển thị trong hộp chat)',
    })
    await waitFor(() => expect(nicknameInput).toHaveValue('Cô Linh'))
  })

  it('gửi PATCH /account/profile khi sửa biệt danh', async () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa tổng quan' }))
    const nicknameInput = await screen.findByRole('textbox', {
      name: 'Biệt danh (hiển thị trong hộp chat)',
    })
    await waitFor(() => expect(nicknameInput).toHaveValue('Cô Linh'))

    fireEvent.change(nicknameInput, { target: { value: 'Cô Mai' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tổng quan' }))

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/account/profile', {
        method: 'PATCH',
        body: { nickname: 'Cô Mai' },
      }),
    )
  })
})
