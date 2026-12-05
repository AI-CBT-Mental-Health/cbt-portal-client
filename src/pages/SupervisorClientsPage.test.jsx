import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SupervisorClientsPage } from './SupervisorClientsPage'

import { notify } from '@/components/ui/notify'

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

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  navigate: vi.fn(),
  setActiveThread: vi.fn(),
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
  useCreateSupervisionThread: () => ({
    mutateAsync: (...args) => mocks.mutateAsync(...args),
    isPending: false,
  }),
}))
vi.mock('@/stores/activeThreadStore', () => ({
  useActiveThreadStore: (select) => select({ setActiveThread: mocks.setActiveThread }),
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
    useNavigate: () => mocks.navigate,
    useParams: () => ({}),
  }
})

beforeEach(() => {
  vi.clearAllMocks()
  mocks.mutateAsync.mockResolvedValue({
    id: 'th-1',
    clientId: 'c1',
    clientAlias: 'Bông',
  })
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

/**
 * Nút "chủ động nhắn tin" — lỗi mở thread KHÔNG dựng popover riêng nữa mà
 * đi qua toast SweetAlert2 (`notify.error`).
 *
 * Lý do: popover bị cắt bởi `overflow-hidden` của khung danh sách, và trạng
 * thái lỗi bị gắn vào một client cụ thể → người dùng cuộn đi mất thông báo.
 * Toast ghim ở góc trên phải nên luôn nhìn thấy.
 */
describe('SupervisorClientsPage — nút nhắn tin báo lỗi qua toast', () => {
  it('báo lỗi qua notify.error khi không mở được cuộc trò chuyện', async () => {
    mocks.mutateAsync.mockRejectedValueOnce(new Error('Bệnh nhân chưa hoàn tất đánh giá.'))
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /Nhắn tin với Bông/i }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Bệnh nhân chưa hoàn tất đánh giá\./)
    expect(mocks.navigate).not.toHaveBeenCalled()
    expect(mocks.setActiveThread).not.toHaveBeenCalled()
  })

  it('không còn popover lỗi tự dựng trong danh sách', async () => {
    mocks.mutateAsync.mockRejectedValueOnce(new Error('Không mở được cuộc trò chuyện'))
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /Nhắn tin với Bông/i }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    // Khối lỗi cũ là PopoverContent với role="alert" → không còn trong DOM.
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('dùng thông báo mặc định khi lỗi không kèm message', async () => {
    mocks.mutateAsync.mockRejectedValueOnce(new Error(''))
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /Nhắn tin với Bông/i }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không mở được cuộc trò chuyện/i)
  })

  /**
   * Lỗi thô từ axios: message nằm trong envelope `{ error: { message } }` của
   * BE, KHÔNG phải `response.data.message`. `toAppError` là chuẩn hoá lỗi
   * chung của repo — nếu trang tự đọc `err.response.data.message` thì luôn ra
   * undefined và user thấy message rỗng.
   */
  it('đọc message BE trong envelope { error: { message } }', async () => {
    const axiosLike = Object.assign(new Error('Request failed with status code 400'), {
      response: { status: 400, data: { error: { code: 'BAD_REQUEST', message: 'Bệnh nhân chưa hoàn tất đánh giá.' } } },
    })
    mocks.mutateAsync.mockRejectedValueOnce(axiosLike)
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /Nhắn tin với Bông/i }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Bệnh nhân chưa hoàn tất đánh giá\./)
  })

  it('mở chat thành công thì không báo lỗi và điều hướng sang /supervisor/chat', async () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /Nhắn tin với Bông/i }))

    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith('/supervisor/chat'))
    expect(notify.error).not.toHaveBeenCalled()
  })
})
