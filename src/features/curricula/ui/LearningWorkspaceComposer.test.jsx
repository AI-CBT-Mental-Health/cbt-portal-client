import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LearningWorkspace } from './LearningWorkspace'

/**
 * Composer giao bài tập — chọn worksheet có cấu trúc từ catalog giáo trình.
 *
 * Ràng buộc provenance: bài giao phải mang theo **ảnh chụp** (snapshot) của
 * worksheet đã chọn — id + nguồn + version — để bài nộp luôn truy được về
 * đúng worksheet, không khớp theo tiêu đề.
 */

const CATALOG = [
  {
    id: 'thought-record-7col',
    title: 'Thought Record 7-cột (Challenging Thoughts)',
    category: 'cognitive',
    duration: '20-30 phút',
    source: 'Provider Guide p.145, 147',
    description: 'Bảng 7 cột đầy đủ.',
    version: 2,
    fields: [
      { id: 'situation', label: '(1) Tình huống', type: 'textarea', required: true },
      { id: 'rateMoodNow', label: '(7) Đánh giá lại tâm trạng (0-100)', type: 'number' },
    ],
  },
  {
    id: 'abc-functional',
    title: 'ABC Functional Analysis',
    category: 'behavioral',
    duration: '15-20 phút',
    source: 'Provider Guide p.148',
    description: 'Phân tích chức năng hành vi.',
    version: 1,
    fields: [{ id: 'antecedent', label: 'Antecedent', type: 'textarea', required: true }],
  },
]

vi.mock('../data/useCbtReference', () => ({
  useCbtReference: () => ({
    data: {
      programs: [
        { id: 'brief-cbt-depression', sessions: [{ number: 1, moduleId: 'provider-m4' }] },
      ],
      modules: [{ id: 'provider-m4', worksheetIds: ['ws-functional-assessment-abc'] }],
    },
  }),
}))

const createExercise = vi.hoisted(() => vi.fn().mockResolvedValue({}))
vi.mock('@/features/treatment/ui/SubmissionInbox', () => ({
  SubmissionInbox: () => <p>Chấm bài của buổi</p>,
}))
vi.mock('./LessonWorksheet', () => ({
  LessonWorksheet: ({ exercise }) => <p>Bài làm {exercise.title}</p>,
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
  useHandouts: () => ({ data: { handouts: CATALOG } }),
  useCreatePersonalHandoutCopy: () => ({ mutate: vi.fn(), isPending: false }),
}))
vi.mock('@/features/exercises/data/useMyHomework', () => ({
  useMyHomework: () => ({ homework: [], isLoading: false }),
}))
const createChat = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 'thread-managed' }))
vi.mock('@/features/chat/data/useChatSocket', () => ({
  useCreateThread: () => ({ mutateAsync: createChat, isPending: false }),
}))
vi.mock('../data/useMyCurricula', () => ({
  useUpdateCurriculum: () => ({ mutateAsync: vi.fn() }),
  fromCurriculumApi: (value) => value,
}))
vi.mock('./LearningSessionRoom', () => ({
  LearningSessionRoom: ({ sessionId }) => <p>Phòng {sessionId}</p>,
}))
vi.mock('@/components/curriculum/course-editor-modal', () => ({
  CourseEditorModal: () => null,
}))
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (select) => select({ user: { id: 't1', role: 'therapist' } }),
}))
vi.mock('@/core/http/httpClient', () => ({
  apiFetch: (...args) => createExercise(...args),
}))

function open() {
  const program = {
    curriculum: {
      id: 'c1',
      templateId: 'tpl-brief-cbt-depression',
      title: 'Trầm cảm',
      authorCounselorId: 't1',
      sessionDurationMin: 50,
    },
    enrollment: { progress: 50, counselorId: 'assigned-therapist' },
    sessions: [
      {
        number: 1,
        title: 'Buổi đầu',
        objectives: ['Mục tiêu'],
        agenda: [{ item: 'Thảo luận' }],
        materials: [],
        lessonPlan: '<p>Giáo án</p>',
      },
    ],
    appointments: [
      { id: 's1', sessionNumber: 1, status: 'scheduled', scheduledAt: '2026-11-27T00:00:00Z' },
    ],
  }
  return render(
    <MemoryRouter>
      <LearningWorkspace
        program={program}
        client={{ id: 'client' }}
        base="/therapist/clients/client"
        therapist
        assignments={[]}
      />
    </MemoryRouter>,
  )
}

async function openComposer() {
  open()
  fireEvent.click(screen.getByRole('button', { name: /Buổi đầu/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Bài tập trị liệu' }))
  fireEvent.click(screen.getByRole('button', { name: 'Giao bài tập' }))
  await screen.findByRole('dialog')
}

describe('assignment composer worksheet catalog', () => {
  beforeEach(() => {
    createExercise.mockReset()
    createExercise.mockResolvedValue({})
  })

  it('defaults to worksheets related to the current program session', async () => {
    await openComposer()
    expect(screen.getByText('ABC Functional Analysis')).toBeInTheDocument()
    expect(screen.queryByText('Thought Record 7-cột (Challenging Thoughts)')).toBeNull()
  })

  it('allows opening the full worksheet library', async () => {
    await openComposer()
    fireEvent.click(screen.getByRole('button', { name: 'Xem toàn bộ kho bài tập' }))
    expect(screen.getByText('Thought Record 7-cột (Challenging Thoughts)')).toBeInTheDocument()
    expect(screen.getByText('ABC Functional Analysis')).toBeInTheDocument()
  })

  it('shows the textbook source of each worksheet', async () => {
    await openComposer()
    fireEvent.click(screen.getByRole('button', { name: 'Xem toàn bộ kho bài tập' }))
    expect(await screen.findByText('Nguồn: Provider Guide p.145, 147')).toBeInTheDocument()
    expect(screen.getByText('Nguồn: Provider Guide p.148')).toBeInTheDocument()
  })

  it('fills the assignment title from the selected worksheet', async () => {
    await openComposer()
    fireEvent.click(await screen.findByText('ABC Functional Analysis'))
    await waitFor(() =>
      expect(screen.getByLabelText('Tên bài tập')).toHaveValue('ABC Functional Analysis'),
    )
  })

  it('persists the worksheet snapshot with the assignment for provenance', async () => {
    await openComposer()
    fireEvent.click(await screen.findByText('ABC Functional Analysis'))
    await waitFor(() =>
      expect(screen.getByLabelText('Tên bài tập')).toHaveValue('ABC Functional Analysis'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Giao bài tập' }))

    await waitFor(() => expect(createExercise).toHaveBeenCalled())
    const [url, options] = createExercise.mock.calls.at(-1)
    expect(url).toBe('/exercises')
    expect(options.body.worksheetSnapshot).toMatchObject({
      handoutId: 'abc-functional',
      title: 'ABC Functional Analysis',
      source: 'Provider Guide p.148',
      catalogVersion: 1,
    })
    expect(options.body.worksheetSnapshot.fields).toHaveLength(1)
  })

  it('keeps a hand-written assignment free of any worksheet snapshot', async () => {
    await openComposer()
    fireEvent.change(screen.getByLabelText('Tên bài tập'), { target: { value: 'Bài tập tự do' } })
    fireEvent.click(screen.getByRole('button', { name: 'Giao bài tập' }))

    await waitFor(() => expect(createExercise).toHaveBeenCalled())
    const [, options] = createExercise.mock.calls.at(-1)
    expect(options.body.worksheetSnapshot).toBeUndefined()
    expect(options.body.title).toBe('Bài tập tự do')
  })
})
