import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { TherapistClientsPage } from './TherapistClientsPage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

vi.mock('@/features/clients/data/useClaimClient', () => ({
  useClaimClient: () => ({ mutate: () => {} }),
  useUnassignedClients: () => ({
    clients: [{ id: 'u1', fullName: 'Patient U', phq9Score: 12, status: 'active' }],
    isLoading: false,
  }),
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
vi.mock('@/features/curricula/data/useCurricula', () => ({
  useCurricula: () => ({ data: { curricula: [] } }),
}))
vi.mock('@/features/chat/data/useChatSocket', () => ({
  useChatThreads: () => ({
    threads: [
      { id: 'th1', clientId: 'c1' },
      { id: 'th2', clientId: 'c2' },
    ],
  }),
}))
vi.mock('@/features/clients/data/useMyClients', () => ({
  useMyClients: () => ({
    clients: [
      {
        id: 'c1',
        fullName: 'Trần Văn A',
        phq9Score: 17,
        severity: 'moderately_severe',
        status: 'active',
        totalSessions: 5,
        lastSessionAt: '2026-10-09',
      },
      {
        id: 'c2',
        fullName: 'Nguyễn Thị B',
        phq9Score: 7,
        severity: 'mild',
        status: 'active',
        totalSessions: 3,
        lastSessionAt: '2026-10-08',
      },
      {
        id: 'c3',
        fullName: 'Lê Văn C',
        phq9Score: 0,
        severity: 'none',
        status: 'inactive',
        totalSessions: 0,
        lastSessionAt: null,
      },
    ],
    isLoading: false,
  }),
  useQuizzes: () => ({ data: { assignments: [] } }),
}))
vi.mock('@/features/schedule/data/useSchedule', () => ({
  useScheduleSessions: () => ({ sessions: [] }),
  useCreateSession: () => ({ mutate: () => {} }),
  useUpdateSession: () => ({ mutate: () => {} }),
  useDeleteSession: () => ({ mutate: () => {} }),
}))
vi.mock('@/stores/authStore', () => ({
  getCurrentUser: () => ({ fullName: 'Therapist', role: 'therapist' }),
}))

describe('TherapistClientsPage — editorial style', () => {
  it('render EditorialHero với eyebrow + serif title có em', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
  })

  it('bác sĩ chỉ có 1 tab → không render segmented tab thừa, chỉ còn bộ lọc', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html).toContain('border-b border-slate-200')
    expect(html).not.toContain('Của tôi (')
  })

  it('Phase D: bác sĩ KHÔNG thấy tab "Bệnh nhân chờ" (việc duyệt là của supervisor)', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html).not.toContain('Bệnh nhân chờ')
    // Không có nút "Nhận" (tự gán bệnh nhân) cho bác sĩ.
    expect(html).not.toContain('>Nhận<')
  })

  it('danh sách nằm trong khung cuộn phân trang (ScrollView + scroll snap)', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    // ScrollView: chiều cao CỐ ĐỊNH + scroll snap dọc.
    expect(html).toContain('data-testid="scroll-view"')
    expect(html).toContain('overflow-y-auto')
    expect(html).toContain('overscroll-contain')
    expect(html).toContain('snap-y')
    // KHÔNG dùng `max-h` — khung cuộn phải cố định để cơ chế snap hoạt động.
    expect(html).not.toContain('max-h-[70vh]')
    // Mỗi trang là 1 `<section>` có điểm neo.
    expect(html).toContain('data-scrollview-page=')
    expect(html).toContain('snap-start')
  })

  it('danh sách có ngữ nghĩa ListView (<ol role="list"> + <li>)', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html).toContain('role="list"')
    expect(html).toMatch(/<li[^>]*>/)
  })

  it('bộ lọc là segmented control (shadcn Button), không còn <button> thô gạch chân', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html).not.toContain('bg-eduwell')
    expect(html).not.toMatch(/border-b-2[^"]*border-slate-900/)
    expect(html).toContain('Cần lưu ý (1)')
    expect(html).toMatch(/aria-pressed="true"[^>]*>Tất cả \(3\)/)
  })

  it('client row dùng EditorialRowList divide-y (không Card)', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html).toContain('divide-y')
    expect(html).toContain('divide-slate-900/[0.06]')
    // Nhóm inset: một bề mặt bo góc chứa cả list, không phải Card riêng từng hàng
    expect(html).toContain('cbt-surface')
    expect(html).not.toContain('bg-card')
  })

  it('client name + meta hiển thị đầy đủ', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html).toContain('Trần Văn A')
    expect(html).toContain('Nguyễn Thị B')
    expect(html).toContain('Lê Văn C')
  })

  it('PHQ-9 score dùng serif + severity color', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html).toContain('17')
    // severity color cho moderately_severe = orange
    expect(html).toMatch(/color:#f97316/)
  })

  it('CTA "Mở chat" / "Tạo chat" là shadcn Button tinted', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html).toMatch(/<button[^>]*bg-brand-600\/10[^>]*data-testid="open-chat-button"/)
    expect(html).toContain('Mở chat')
    expect(html).toContain('Tạo chat')
  })

  it('nhân vật chính: điểm PHQ-9 dẫn đầu mỗi hàng, ca nặng nhất lên đầu', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html.indexOf('Trần Văn A')).toBeLessThan(html.indexOf('Nguyễn Thị B'))
    expect(html).toContain('Tạm dừng')
  })

  it('không dùng gradient hero bg-eduwell', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html).not.toContain('bg-eduwell')
  })

  it('has aria-pressed cho tab', () => {
    const html = renderWithRouter(<TherapistClientsPage />)
    expect(html).toContain('aria-pressed')
  })
})
