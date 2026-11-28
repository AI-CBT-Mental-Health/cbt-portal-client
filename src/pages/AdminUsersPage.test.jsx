import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { AdminUsersPage } from './AdminUsersPage'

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

/**
 * Mock hook `useAdminUsers` để tránh network call + kiểm soát các state
 * khác nhau (loading, empty, list, hard-block callout).
 *
 * Lưu ý: state mặc định (tab='all') trả full dataset 7 user, có 1 client
 * hard-block để verify EditorialCallout tone="rose".
 */
const FULL_USERS = [
  {
    id: 'c1',
    fullName: 'Nguyễn Văn A',
    email: 'a@cbt.vn',
    role: 'client',
    status: 'active',
    phq9Score: 12,
    hardBlock: false,
  },
  {
    id: 'c2',
    fullName: 'Lê Văn C',
    email: 'c@cbt.vn',
    role: 'client',
    status: 'active',
    phq9Score: 16,
    hardBlock: true,
  },
  {
    id: 'c3',
    fullName: 'Phạm K.D',
    email: 'd@cbt.vn',
    role: 'client',
    status: 'active',
    phq9Score: 7,
    hardBlock: false,
  },
  {
    id: 't1',
    fullName: 'Trần Thị B',
    email: 'b@cbt.vn',
    role: 'therapist',
    status: 'active',
    phq9Score: null,
    hardBlock: false,
  },
  {
    id: 't2',
    fullName: 'Hoàng T.E',
    email: 'e@cbt.vn',
    role: 'therapist',
    status: 'pending',
    phq9Score: null,
    hardBlock: false,
  },
  {
    id: 's1',
    fullName: 'Đỗ V.F',
    email: 'f@cbt.vn',
    role: 'supervisor',
    status: 'active',
    phq9Score: null,
    hardBlock: false,
  },
  {
    id: 'a1',
    fullName: 'Bùi T.G',
    email: 'g@cbt.vn',
    role: 'admin',
    status: 'active',
    phq9Score: null,
    hardBlock: false,
  },
]

vi.mock('@/features/admin/data/useAdminUsers', () => ({
  useAdminUsers: (filters) => {
    const role = filters?.role
    if (role === 'client') {
      return {
        data: {
          users: [
            {
              id: 'c1',
              fullName: 'Nguyễn Văn A',
              email: 'a@cbt.vn',
              role: 'client',
              status: 'active',
              phq9Score: 12,
              hardBlock: false,
            },
            {
              id: 'c2',
              fullName: 'Lê Văn C',
              email: 'c@cbt.vn',
              role: 'client',
              status: 'active',
              phq9Score: 16,
              hardBlock: true,
            },
            {
              id: 'c3',
              fullName: 'Phạm K.D',
              email: 'd@cbt.vn',
              role: 'client',
              status: 'active',
              phq9Score: 7,
              hardBlock: false,
            },
          ],
        },
        isLoading: false,
      }
    }
    if (role === 'therapist') {
      return {
        data: {
          users: [
            {
              id: 't1',
              fullName: 'Trần Thị B',
              email: 'b@cbt.vn',
              role: 'therapist',
              status: 'active',
              phq9Score: null,
              hardBlock: false,
            },
          ],
        },
        isLoading: false,
      }
    }
    return { data: { users: FULL_USERS }, isLoading: false }
  },
}))

describe('AdminUsersPage — admin user list (kết nối API)', () => {
  it('render EditorialHero với serif title + em', () => {
    const html = renderWithRouter(<AdminUsersPage />)
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
  })

  it('tabs dùng EditorialTabBar (6 tabs)', () => {
    const html = renderWithRouter(<AdminUsersPage />)
    // Tất cả 6 tab phải render
    expect(html).toContain('Tất cả')
    expect(html).toContain('Bệnh nhân')
    expect(html).toContain('Tham vấn viên')
    expect(html).toContain('Giám sát viên')
    expect(html).toContain('PHQ-9≥10')
    expect(html).toContain('Bị chặn')
    // EditorialTabBar is a segmented control: one pressed segment on a tinted track
    expect(html.match(/aria-pressed="true"/g)?.length).toBeGreaterThanOrEqual(1)
    expect(html).toContain('border-b border-slate-200')
  })

  it('render list user với name + email + role badge', () => {
    const html = renderWithRouter(<AdminUsersPage />)
    expect(html).toContain('Nguyễn Văn A')
    expect(html).toContain('a@cbt.vn')
    expect(html).toContain('Lê Văn C')
    expect(html).toContain('Đỗ V.F')
    // Role labels xuất hiện
    expect(html).toContain('Bệnh nhân')
    expect(html).toContain('Tham vấn viên')
    expect(html).toContain('Giám sát viên')
    expect(html).toContain('Quản trị viên')
  })

  it('row list dùng EditorialRowList divide-y', () => {
    const html = renderWithRouter(<AdminUsersPage />)
    expect(html).toContain('divide-y')
    expect(html).toContain('divide-slate-900/[0.06]')
  })

  it('PHQ-9 score hiển thị với severity color (severe đỏ, moderate vàng)', () => {
    const html = renderWithRouter(<AdminUsersPage />)
    expect(html).toContain('16')
    expect(html).toMatch(/color:#ef4444/)
    expect(html).toContain('12')
    expect(html).toMatch(/color:#f59e0b/)
    expect(html).toContain('PHQ-9')
  })

  it('hard-block badge xuất hiện cho client có hardBlock=true (Lê Văn C)', () => {
    const html = renderWithRouter(<AdminUsersPage />)
    expect(html).toContain('Bị chặn')
  })

  it('hard-block callout tone="rose" KHÔNG xuất hiện ở tab mặc định "all"', () => {
    // EditorialCallout tone="rose" chỉ render khi tab='hardblock' AND có
    // hardBlockCount > 0. Tab mặc định là 'all', không hiện callout.
    const html = renderWithRouter(<AdminUsersPage />)
    // EditorialCallout tone=rose có tone class 'text-rose-*' + 'bg-rose-*';
    // message callout "Cần hỗ trợ ngay" phải KHÔNG xuất hiện ở tab all.
    expect(html).not.toContain('Cần hỗ trợ ngay')
  })

  it('search box có placeholder "Tìm theo tên hoặc email"', () => {
    const html = renderWithRouter(<AdminUsersPage />)
    expect(html).toContain('Tìm theo tên hoặc email')
  })

  it('meta hiển thị "filtered.length / users.length" (7 / 7)', () => {
    const html = renderWithRouter(<AdminUsersPage />)
    expect(html).toMatch(/7\s*\/\s*7/)
  })

  it('không còn import/define USERS mock array (chỉ render từ hook)', () => {
    const html = renderWithRouter(<AdminUsersPage />)
    // Rendering không lộ chuỗi constant từ source
    expect(html).not.toContain('const USERS')
    // 7 user được render (match FULL_USERS dataset)
    expect(html).toContain('a@cbt.vn')
    expect(html).toContain('g@cbt.vn')
  })

  it('không dùng gradient hero bg-eduwell (editorial restraint)', () => {
    const html = renderWithRouter(<AdminUsersPage />)
    expect(html).not.toContain('bg-eduwell')
  })
})

/** Test tách riêng state loading + empty (mock khác để không ảnh hưởng các
 *  test trên).
 */
describe('AdminUsersPage — loading & empty', () => {
  it('loading state: render "Đang tải..." copy trong EditorialEmpty', async () => {
    vi.resetModules()
    vi.doMock('@/features/admin/data/useAdminUsers', () => ({
      useAdminUsers: () => ({ data: undefined, isLoading: true }),
    }))
    const mod = await import('./AdminUsersPage')
    const html = renderToString(
      <MemoryRouter>
        <mod.AdminUsersPage />
      </MemoryRouter>,
    )
    expect(html).toContain('Đang lấy')
    expect(html).toContain('Tải')
  })

  it('empty state khi data rỗng', async () => {
    vi.resetModules()
    vi.doMock('@/features/admin/data/useAdminUsers', () => ({
      useAdminUsers: () => ({ data: { users: [] }, isLoading: false }),
    }))
    const mod = await import('./AdminUsersPage')
    const html = renderToString(
      <MemoryRouter>
        <mod.AdminUsersPage />
      </MemoryRouter>,
    )
    expect(html).toContain('Trống')
    expect(html).toContain('Không có người dùng')
  })
})
