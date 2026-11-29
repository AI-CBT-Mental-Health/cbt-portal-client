import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { LearningWorkspace } from './LearningWorkspace'

vi.mock('@/features/treatment/ui/SubmissionInbox', () => ({
  SubmissionInbox: () => <p>Chấm bài của buổi</p>,
}))
vi.mock('./LessonWorksheet', () => ({
  LessonWorksheet: ({ exercise }) => <p>Bài làm {exercise.title}</p>,
}))
vi.mock('@/pages/ClientQuizAttemptPage', () => ({
  ClientQuizAttemptPage: ({ assignmentId }) => <p>Đang làm {assignmentId}</p>,
}))
vi.mock('@/features/quiz/data/useQuizzes', () => ({
  useAssignQuiz: () => ({ mutateAsync: vi.fn() }),
  useCreateQuiz: () => ({ mutateAsync: vi.fn() }),
}))
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useQuery: () => ({ data: { materials: [] } }),
  useMutation: () => ({ mutate: vi.fn() }),
}))

vi.mock('@/features/handouts/data/useHandouts', () => ({
  useHandouts: () => ({ data: { handouts: [] } }),
}))
vi.mock('@/features/exercises/data/useMyHomework', () => ({
  useMyHomework: () => ({ homework: [], isLoading: false }),
}))

const createChat = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 'thread-managed' }))
vi.mock('@/features/chat/data/useChatSocket', () => ({
  useCreateThread: () => ({ mutateAsync: createChat, isPending: false }),
}))
const save = vi.hoisted(() => vi.fn().mockResolvedValue({}))
vi.mock('../data/useMyCurricula', () => ({
  useUpdateCurriculum: () => ({ mutateAsync: save }),
  fromCurriculumApi: (value) => value,
}))
vi.mock('./LearningSessionRoom', () => ({
  LearningSessionRoom: ({ sessionId }) => <p>Phòng {sessionId}</p>,
}))
vi.mock('@/components/curriculum/course-editor-modal', () => ({
  CourseEditorModal: ({ onSave }) => (
    <button onClick={() => onSave({ title: 'Updated' })}>Lưu thay đổi</button>
  ),
}))
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (select) => select({ user: { id: 't1', role: 'client' } }),
}))

function open(therapist = true) {
  const program = {
    curriculum: { id: 'c1', title: 'Trầm cảm', authorCounselorId: 't1', sessionDurationMin: 50 },
    enrollment: { progress: 50, counselorId: 'assigned-therapist' },
    sessions: [
      {
        number: 1,
        title: 'Buổi đầu',
        objectives: ['Mục tiêu'],
        agenda: [{ item: 'Thảo luận' }],
        materials: [{ url: 'https://example.org/a', name: 'Tài liệu' }],
        lessonPlan: '<p>Giáo án</p>',
      },
      { number: 2, title: 'Buổi tiếp theo', objectives: [], agenda: [], materials: [] },
    ],
    appointments: [
      { id: 's1', sessionNumber: 1, status: 'completed', scheduledAt: '2026-11-26T00:00:00Z' },
      { id: 's2', sessionNumber: 1, status: 'scheduled', scheduledAt: '2026-11-27T00:00:00Z' },
      { id: 's3', sessionNumber: 2, status: 'scheduled', scheduledAt: '2026-11-28T00:00:00Z' },
    ],
  }
  return render(
    <MemoryRouter>
      <LearningWorkspace
        program={program}
        client={{ id: 'client' }}
        base="/client/curriculum"
        therapist={therapist}
        quizzes={[
          {
            id: 'q1',
            courseId: 'c1',
            sessionNumber: 1,
            title: 'Kiểm tra',
            status: 'completed',
            score: 8,
            maxScore: 10,
          },
        ]}
        assignments={[
          { id: 'a1', sessionId: 's1', title: 'Nhật ký', gradeScore: 90, dueDate: '2026-11-28' },
        ]}
      />
    </MemoryRouter>,
  )
}
describe('learning workspace actions', () => {
  it('opens chat with the enrollment counselor instead of the curriculum author', async () => {
    open(false)
    fireEvent.click(screen.getByRole('button', { name: 'Trao đổi với người đồng hành' }))
    await waitFor(() =>
      expect(createChat).toHaveBeenCalledWith({ counselorId: 'assigned-therapist' }),
    )
  })
  it('opens the current client chat for therapists', async () => {
    open(true)
    fireEvent.click(screen.getByRole('button', { name: 'Trao đổi với người đồng hành' }))
    await waitFor(() => expect(createChat).toHaveBeenCalledWith({ clientId: 'client' }))
  })
  it('offers source-grounded AI help in the selected lesson', () => {
    open(false)
    fireEvent.click(screen.getByRole('button', { name: /Buổi đầu/ }))
    expect(
      screen.getByRole('heading', { name: 'Hỏi đáp nội dung buổi học cùng AI' }),
    ).toBeInTheDocument()
  })
  it('bounds the session list and exercise workspace with keyboard-accessible scroll regions', () => {
    open(false)
    const sessions = screen.getByRole('region', { name: 'Danh sách phiên điều trị' })
    expect(sessions.tabIndex).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: /Buổi đầu/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Bài tập trị liệu' }))
    expect(screen.getByRole('heading', { name: 'Bài tập của bạn' })).toBeTruthy()
    expect(screen.queryByRole('tab', { name: 'Ôn tập nhanh' })).toBeNull()
    expect(screen.getByText('Bài làm Nhật ký')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Lịch bài tập' })).toBeNull()
  })

  it.each([true, false])(
    'keeps the session room tab when switching lessons (therapist: %s)',
    (therapist) => {
      open(therapist)
      fireEvent.click(screen.getByRole('button', { name: /Buổi đầu/ }))
      fireEvent.click(screen.getByRole('button', { name: 'Phòng phiên' }))
      fireEvent.click(screen.getByRole('button', { name: 'Chuyển đến buổi 2' }))
      expect(screen.getByRole('button', { name: 'Phòng phiên' })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(screen.getByText('Phòng s3')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Chuyển đến buổi 1' }))
      expect(screen.getByText('Phòng s2')).toBeTruthy()
    },
  )
  it('shows materials and changes appointment rooms', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: /Buổi đầu/ }))
    expect(screen.getByRole('button', { name: '1. Tài liệu' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Tải xuống/ }).href).toBe('https://example.org/a')
    fireEvent.click(screen.getByRole('button', { name: 'Phòng phiên' }))
    expect(screen.getByText('Phòng s2')).toBeTruthy()
    HTMLElement.prototype.scrollIntoView = vi.fn()
    fireEvent.click(screen.getByRole('combobox', { name: 'Chọn lịch hẹn' }))
    fireEvent.click(screen.getByRole('option', { name: /Đã kết thúc/ }))
    expect(screen.getByText('Phòng s1')).toBeTruthy()
    expect(screen.getByRole('link', { name: /Tạo hoặc xem lịch hẹn/ })).toBeTruthy()
  })
  it('saves course edits through the curriculum mutation', async () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa chương trình' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith({ id: 'c1', patch: { title: 'Updated' } }),
    )
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Lưu thay đổi' })).toBeNull())
  })
  it('shows assigned exercises and quiz results in the session', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: /Buổi đầu/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Bài tập trị liệu' }))
    expect(screen.getByText('Nhật ký')).toBeTruthy()
    expect(screen.queryByText('Kiểm tra')).toBeNull()
    expect(screen.getByRole('button', { name: 'Giao bài tập' })).toBeTruthy()
  })
  it('lets clients open their quiz without editing the course', () => {
    open(false)
    fireEvent.click(screen.getByRole('button', { name: /Buổi đầu/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Bài tập trị liệu' }))
    expect(screen.queryByRole('tab', { name: /Đã nộp/ })).toBeNull()
    expect(screen.getByText('Bài làm Nhật ký')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Lịch bài tập' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Chỉnh sửa chương trình' })).toBeNull()
  })
})
