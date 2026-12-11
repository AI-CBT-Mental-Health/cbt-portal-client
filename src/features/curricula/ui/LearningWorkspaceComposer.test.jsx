import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LearningWorkspace } from './LearningWorkspace'

/**
 * "Giao bài tập" phải **mở một route riêng** để soạn bài tập, không mở popup:
 * bảng 7 cột cần chỗ rộng và URL giúp tải lại không mất dữ liệu đang soạn.
 * Route đích nhận `sessionNumber` + `appointmentId` để trang soạn biết buổi nào.
 */

const handoutsState = vi.hoisted(() => ({ current: { data: { handouts: [] } } }))

vi.mock('../data/useCbtReference', () => ({
  useCbtReference: () => ({
    data: {
      programs: [
        { id: 'brief-cbt-depression', sessions: [{ number: 1, moduleId: 'provider-m4' }] },
      ],
      modules: [{ id: 'provider-m4', worksheetIds: ['ws-thought-record-7col'] }],
    },
  }),
}))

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
  useHandouts: () => handoutsState.current,
  useCreatePersonalHandoutCopy: () => ({ mutate: vi.fn(), isPending: false, reset: vi.fn() }),
}))
vi.mock('@/features/exercises/data/useMyHomework', () => ({
  useMyHomework: () => ({ homework: [], isLoading: false }),
}))
vi.mock('@/features/chat/data/useChatSocket', () => ({
  useCreateThread: () => ({
    mutateAsync: vi.fn().mockResolvedValue({ id: 't' }),
    isPending: false,
  }),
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
vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn().mockResolvedValue({}) }))

const PROGRAM = {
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

function open() {
  return render(
    <MemoryRouter
      initialEntries={['/therapist/clients/client/courses/c1/workspace?sessionNumber=1']}
    >
      <Routes>
        <Route
          path="/therapist/clients/:clientId/courses/:courseId/workspace"
          element={
            <LearningWorkspace
              program={PROGRAM}
              client={{ id: 'client', nickname: 'Bông' }}
              base="/therapist/clients/client"
              therapist
              assignments={[]}
            />
          }
        />
        <Route
          path="/therapist/clients/:clientId/courses/:courseId/assignments/new"
          element={<p>Trang soạn bài tập</p>}
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('assignment composer navigation', () => {
  beforeEach(() => {
    handoutsState.current = { data: { handouts: [] } }
  })

  it('navigates to the dedicated composer page instead of opening a dialog', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Bài tập trị liệu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Giao bài tập' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('Trang soạn bài tập')).toBeInTheDocument()
  })
})
