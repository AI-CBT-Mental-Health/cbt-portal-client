/**
 * @file SchedulePage.createSlot.test — bấm ô trống trên lịch để tạo buổi hẹn.
 *
 * Trước đây `/therapist/schedule` KHÔNG có đường tạo: đường duy nhất là
 * `/therapist/clients` → drawer hồ sơ → "Tạo phiên điều trị". Người dùng nhìn thấy
 * chỗ trống trên lịch nhưng không đặt lịch được ngay tại đó.
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SchedulePage } from './SchedulePage'

vi.mock('@/core/http/httpClient', () => ({
  apiFetch: vi.fn(async () => ({
    enrollments: [
      { id: 'e1', curriculumId: 'course1', counselorId: 'u-therapist', status: 'active' },
    ],
  })),
}))
vi.mock('@/features/curricula/data/useCurricula', () => ({
  useCurricula: () => ({
    data: {
      curricula: [{ id: 'course1', title: 'CBT', sessions: [{ number: 1, title: 'Làm quen' }] }],
    },
  }),
}))

const createSession = vi.fn()
const updateSession = vi.fn()
const deleteSession = vi.fn()

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    MemoryRouter: actual.MemoryRouter,
    useNavigate: () => () => {},
    useParams: () => ({}),
  }
})

vi.mock('@/features/schedule/data/useSchedule', () => ({
  useScheduleSessions: () => ({ sessions: [], isLoading: false }),
  useUpdateSession: () => ({ mutate: updateSession }),
  useDeleteSession: () => ({ mutate: deleteSession }),
  useCreateSession: () => ({ mutate: createSession }),
  useRecurringRules: () => ({ data: { recurringRules: [] } }),
}))

vi.mock('@/features/clients/data/useMyClients', () => ({
  useMyClients: () => ({
    clients: [
      { id: 'c1', nickname: 'Minh Anh', anonCode: 'A-01' },
      { id: 'c2', nickname: 'Bảo Châu', anonCode: 'B-02' },
    ],
  }),
  useCreateQuiz: () => ({ mutate: vi.fn() }),
  useAssignQuiz: () => ({ mutate: vi.fn() }),
}))

vi.mock('@/features/quiz/data/useQuizAssignment', () => ({
  useQuizAssignment: () => ({ handleQuizSubmit: vi.fn() }),
}))

vi.mock('@/app/providers/toastStore', () => ({
  useToastStore: () => () => () => {},
}))

vi.mock('@dnd-kit/core', () => ({
  DndContext: ({ children }) => <div>{children}</div>,
  useSensor: () => ({}),
  useSensors: () => [],
  PointerSensor: function () {},
  closestCenter: () => 0,
  useDraggable: () => ({ attributes: {}, listeners: {}, setNodeRef: () => {} }),
  useDroppable: () => ({ setNodeRef: () => {} }),
  useDroppableArea: () => ({}),
  useDndContext: () => ({ active: null }),
}))

vi.mock('@/features/schedule/domain/conflictDetector', () => ({
  detectConflicts: () => [],
  detectConflictsForSession: () => [],
  detectSeverity: () => 'none',
}))

vi.mock('@/stores/authStore', () => ({
  getCurrentUser: () => ({ id: 'u-therapist', role: 'therapist' }),
  useAuthStore: (selector) => selector({ user: { id: 'u-therapist', role: 'therapist' } }),
}))

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <SchedulePage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  HTMLElement.prototype.scrollIntoView = vi.fn()
  createSession.mockImplementation((_body, { onSuccess }) => onSuccess?.({ id: 'new-1' }))
})

describe('SchedulePage — bấm ô trống để tạo buổi hẹn', () => {
  it('ô trống có nhãn tạo buổi hẹn (view Tuần)', () => {
    renderPage()
    const slots = screen.getAllByLabelText(/Tạo buổi hẹn lúc/)
    expect(slots.length).toBeGreaterThan(0)
  })

  it('bấm ô trống → mở form tạo phiên điều trị mới', async () => {
    renderPage()

    const slot = screen.getAllByLabelText('Tạo buổi hẹn lúc 09:00')[0]
    fireEvent.click(slot)

    await waitFor(() => expect(screen.getByText('Tạo phiên điều trị mới')).toBeTruthy())
  })

  it('bấm ô trống → form tạo mở với ô "Khách hàng" là PICKER (không phải text input)', async () => {
    renderPage()

    fireEvent.click(screen.getAllByLabelText('Tạo buổi hẹn lúc 09:00')[0])

    await waitFor(() => expect(screen.getByText('Tạo phiên điều trị mới')).toBeTruthy())
    expect(screen.getByRole('combobox', { name: /Khách hàng/ })).toBeTruthy()
  })

  it('lưu mà chưa chọn khách hàng → bị chặn, không gọi API', async () => {
    renderPage()

    fireEvent.click(screen.getAllByLabelText('Tạo buổi hẹn lúc 09:00')[0])
    await waitFor(() => expect(screen.getByText('Tạo phiên điều trị mới')).toBeTruthy())

    fireEvent.change(screen.getByLabelText(/Tiêu đề/), { target: { value: 'Buổi tư vấn' } })
    fireEvent.click(screen.getByRole('button', { name: /Tạo phiên điều trị|Lưu/ }))

    expect(screen.getByRole('button', { name: /Tạo phiên điều trị|Lưu/ })).toBeDisabled()
    expect(createSession).not.toHaveBeenCalled()
  })

  it('chọn khách hàng rồi lưu → gọi POST với clientId đã chọn', async () => {
    renderPage()

    fireEvent.click(screen.getAllByLabelText('Tạo buổi hẹn lúc 09:00')[0])
    await waitFor(() => expect(screen.getByText('Tạo phiên điều trị mới')).toBeTruthy())

    // Mở picker → chọn 1 bệnh nhân.
    fireEvent.click(screen.getByRole('combobox', { name: /Khách hàng/ }))
    await waitFor(() => expect(screen.getByRole('option', { name: /Minh Anh/ })).toBeTruthy())
    fireEvent.click(screen.getByRole('option', { name: /Minh Anh/ }))

    fireEvent.change(screen.getByLabelText(/Tiêu đề/), { target: { value: 'Buổi tư vấn' } })
    fireEvent.click(screen.getByRole('button', { name: /Tạo phiên điều trị|Lưu/ }))

    expect(createSession).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: /Chương trình điều trị/ })).not.toBeDisabled(),
    )
    fireEvent.click(screen.getByRole('combobox', { name: /Chương trình điều trị/ }))
    fireEvent.click(await screen.findByRole('option', { name: 'CBT' }))
    fireEvent.click(screen.getByRole('button', { name: /Tạo phiên điều trị|Lưu/ }))
    await waitFor(() => expect(createSession).toHaveBeenCalled())
    const [body] = createSession.mock.calls[0]
    expect(body.clientId).toBe('c1')
    expect(body.clientName).toBe('Minh Anh')
  })
})
