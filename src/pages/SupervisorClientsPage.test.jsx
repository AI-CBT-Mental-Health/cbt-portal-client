import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { SupervisorClientsPage } from './SupervisorClientsPage'

/**
 * Test cho SupervisorClientsPage — tập trung vào filter "Cần lưu ý".
 *
 * BUG (tìm ra khi rà soát): `clientSeverity()` trả về severity dạng GẠCH DƯỚI
 * (`moderately_severe`) vì đó là chuẩn canonical trong
 * `shared/constants/severity.js`. Nhưng filter "Cần lưu ý" ở
 * `SupervisorClientsPage` so sánh với chuỗi GẠCH NGANG (`moderately-severe`)
 * → bệnh nhân mức "trung bình nặng" rớt khỏi filter, dù `TherapistClientsPage`
 * (cùng ý nghĩa) dùng `needsSafetyWatch` nên không bị lỗi.
 *
 * Hệ quả lâm sàng: giám sát viên không thấy bệnh nhân cần lưu ý trong danh
 * sách phân công — cùng loại âm thầm nguy hiểm với filter "Cần lưu ý" rỗng.
 */

vi.mock('@/features/clients/data/useClaimClient', () => ({
  useClaimClient: () => ({ mutate: () => {} }),
  useUnassignedClients: () => ({
    clients: [],
    isLoading: false,
    fetchNextPage: () => {},
    hasNextPage: false,
    isFetchingNextPage: false,
  }),
}))
vi.mock('@/features/clients/ui/AssignCounselorModal', () => ({
  AssignCounselorModal: () => null,
}))
vi.mock('@/features/chat/data/useChatSocket', () => ({
  useCreateSupervisionThread: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))
vi.mock('@/stores/activeThreadStore', () => ({
  useActiveThreadStore: () => vi.fn(),
}))
vi.mock('@/features/counselors/data/useCounselors', () => ({
  useCounselors: () => ({ data: { counselors: [] } }),
}))
vi.mock('@/features/clients/data/useMyClients', () => ({
  useMyClients: () => ({
    clients: [
      // `moderately_severe` (gạch dưới) — chuẩn canonical của `clientSeverity()`.
      {
        id: 'c1',
        fullName: 'Trần Văn A',
        nickname: 'Bông',
        phq9Score: 17,
        severity: 'moderately_severe',
        status: 'active',
      },
      { id: 'c2', fullName: 'Nguyễn Thị B', phq9Score: 24, severity: 'severe', status: 'active' },
      { id: 'c3', fullName: 'Lê Văn C', phq9Score: 7, severity: 'mild', status: 'inactive' },
      // Mức ngưỡng của "Cần lưu ý" — trung bình trở lên thì vào.
      { id: 'c4', fullName: 'Phạm Thị D', phq9Score: 12, severity: 'moderate', status: 'active' },
    ],
    isLoading: false,
    fetchNextPage: () => {},
    hasNextPage: false,
    isFetchingNextPage: false,
  }),
  useQuizzes: () => ({ data: { assignments: [], quizzes: [] } }),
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

function renderPage() {
  return render(
    <MemoryRouter>
      <SupervisorClientsPage />
    </MemoryRouter>,
  )
}

/** Bấm filter theo nhãn và trả về các tên bệnh nhân đang hiện. */
function filterBy(label) {
  const { unmount } = renderPage()
  fireEvent.click(screen.getByRole('button', { name: new RegExp(label) }))
  const names = screen
    .queryAllByText(/Trần Văn A|Bông|Nguyễn Thị B|Lê Văn C|Phạm Thị D/)
    .map((el) => el.textContent)
  unmount()
  return names
}

describe('SupervisorClientsPage — filter mức độ', () => {
  it('render tất cả bệnh nhân khi chưa lọc', () => {
    renderPage()
    expect(screen.getByText('Bông')).toBeInTheDocument()
    expect(screen.getByText('Nguyễn Thị B')).toBeInTheDocument()
    expect(screen.getByText('Lê Văn C')).toBeInTheDocument()
  })

  it('danh sách nằm trong khung cuộn phân trang (ScrollView + scroll snap)', () => {
    const { container } = renderPage()
    expect(container.querySelector('[data-testid="scroll-view"]')).not.toBeNull()
    // KHÔNG dùng `max-h` — khung cuộn phải cố định để cơ chế snap hoạt động.
    expect(container.innerHTML).not.toContain('max-h-[70vh]')
  })

  it('filter "Cần lưu ý" giữ lại bệnh nhân mức TB nặng (moderately_severe)', () => {
    const names = filterBy('Cần lưu ý')
    // `moderately_severe` + `severe` + `moderate` phải còn; `mild` phải bị lọc.
    expect(names).toContain('Bông')
    expect(names).toContain('Nguyễn Thị B')
    expect(names).toContain('Phạm Thị D')
    expect(names).not.toContain('Lê Văn C')
  })

  it('filter "Đang hoạt động" / "Tạm dừng" lọc theo status', () => {
    const active = filterBy('Đang hoạt động')
    expect(active).toContain('Bông')
    expect(active).not.toContain('Lê Văn C')
  })

  /**
   * Quy tắc ẩn danh: giám sát viên thấy BIỆT DANH của client, không thấy tên
   * pháp lý. Chưa đặt biệt danh → fallback tên (đã mask ở BE cho therapist).
   */
  it('links each client to their treatment programs and eLearning', () => {
    renderPage()
    expect(screen.getByRole('link', { name: 'Bông' })).toHaveAttribute(
      'href',
      '/supervisor/clients/c1',
    )
  })

  it('hiển thị biệt danh thay vì tên pháp lý', () => {
    renderPage()
    expect(screen.getByText('Bông')).toBeInTheDocument()
    expect(screen.queryByText('Trần Văn A')).toBeNull()
  })
})
