import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AssignmentComposerPage } from './AssignmentComposerPage'

/**
 * Trang soạn bài tập là một **route riêng**, không phải popup:
 *   /therapist/clients/:clientId/courses/:courseId/assignments/new?sessionNumber=1
 *
 * Ràng buộc provenance: bài giao phải mang theo **ảnh chụp** (snapshot) của
 * worksheet đã chọn — id + nguồn + version — để bài nộp luôn truy được về đúng
 * worksheet, không khớp theo tiêu đề.
 *
 * Catalog của trang là STATIC_HANDOUTS (giáo trình) cộng với các bảng cá nhân
 * hợp lệ từ API; dòng API chỉ có mô tả (không có field/bảng) bị loại.
 */

const handoutsState = vi.hoisted(() => ({ current: { data: { handouts: [] } } }))

/** Học liệu của bệnh nhân — mutable để test dựng được danh sách program bất thường. */
const learningState = vi.hoisted(() => ({ current: { data: null, isLoading: false, error: null } }))

const PERSONAL_HANDOUT = {
  id: 'personal-abc-copy',
  scope: 'personal',
  title: 'Bản cá nhân ABC',
  category: 'behavioral',
  source: 'Bản cá nhân',
  description: 'Bản sao cá nhân của ABC.',
  version: 3,
  fields: [{ id: 'antecedent', label: 'Antecedent', type: 'textarea', required: true }],
  layout: {
    type: 'table',
    tables: [
      {
        id: 'personal-abc',
        title: 'Bảng ABC cá nhân',
        columns: [{ id: 'antecedent', label: 'Antecedent' }],
        rows: [{ id: 'row-1', label: '', cells: ['antecedent'] }],
      },
    ],
  },
}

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

vi.mock('../data/useLearning', () => ({
  useLearning: () => learningState.current,
}))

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

const createExercise = vi.hoisted(() => vi.fn().mockResolvedValue({}))
vi.mock('@/core/http/httpClient', () => ({
  apiFetch: (...args) => createExercise(...args),
}))

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))

vi.mock('@/features/handouts/data/useHandouts', () => ({
  useHandouts: () => handoutsState.current,
  useCreatePersonalHandoutCopy: () => ({ mutate: vi.fn(), isPending: false, reset: vi.fn() }),
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (select) => select({ user: { id: 't1', role: 'therapist' } }),
}))

function renderPage() {
  return render(
    <MemoryRouter
      initialEntries={['/therapist/clients/client/courses/c1/assignments/new?sessionNumber=1']}
    >
      <Routes>
        <Route
          path="/therapist/clients/:clientId/courses/:courseId/assignments/new"
          element={<AssignmentComposerPage />}
        />
        <Route
          path="/therapist/clients/:clientId/courses/:courseId/workspace"
          element={<p>Trở lại buổi trị liệu</p>}
        />
      </Routes>
    </MemoryRouter>,
  )
}

async function selectThoughtRecord() {
  fireEvent.click(screen.getByRole('button', { name: 'Bản ghi suy nghĩ 7 cột' }))
  fireEvent.click(screen.getByRole('button', { name: 'Sử dụng bài tập này' }))
  await waitFor(() =>
    expect(screen.getByLabelText('Tên bài tập')).toHaveValue('Bản ghi suy nghĩ 7 cột'),
  )
}

describe('assignment composer page', () => {
  beforeEach(() => {
    createExercise.mockReset()
    createExercise.mockResolvedValue({})
    handoutsState.current = { data: { handouts: [PERSONAL_HANDOUT] } }
    learningState.current = {
      data: {
        client: { id: 'client', nickname: 'Bông' },
        programs: [PROGRAM],
        assignments: [],
      },
      isLoading: false,
      error: null,
    }
  })

  it('ignores programs whose curriculum was soft-deleted instead of crashing', () => {
    // BE trả enrollment còn sống nhưng giáo trình đã xoá mềm → `curriculum`
    // là `undefined`. Đọc `.id` trực tiếp sẽ ném TypeError và cả trang trắng.
    learningState.current = {
      data: {
        client: { id: 'client', nickname: 'Bông' },
        programs: [{ curriculum: undefined, enrollment: { progress: 0 }, sessions: [] }, PROGRAM],
        assignments: [],
      },
      isLoading: false,
      error: null,
    }
    renderPage()
    expect(screen.getByRole('heading', { name: 'Giao bài tập' })).toBeInTheDocument()
  })

  it('is a full page, not a dialog, with the library above the form', async () => {
    renderPage()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Giao bài tập' })).toBeInTheDocument()
    const body = screen.getByRole('region', { name: 'Nội dung giao bài tập' })
    expect(within(body).getByRole('region', { name: 'Kho bài tập CBT' })).toBeInTheDocument()
    expect(within(body).getByRole('region', { name: 'Yêu cầu bài nộp' })).toBeInTheDocument()
  })

  it('defaults to worksheets related to the current program session', () => {
    renderPage()
    expect(screen.getByText('Bản ghi suy nghĩ 7 cột')).toBeInTheDocument()
    expect(screen.queryByText('Đánh giá chức năng ABC')).toBeNull()
  })

  it('allows opening the full worksheet library', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Xem toàn bộ kho bài tập' }))
    expect(screen.getByText('Bản ghi suy nghĩ 7 cột')).toBeInTheDocument()
    expect(screen.getByText('Đánh giá chức năng ABC')).toBeInTheDocument()
    expect(screen.getByText('Bản cá nhân ABC')).toBeInTheDocument()
  })

  it('opens the whole library right away when the session links no worksheet', () => {
    // Chương trình tự soạn (không phải template có module nguồn) → buổi không
    // gắn worksheet nào. Kho rỗng lúc mở trang không cho biết phải làm gì.
    learningState.current = {
      data: {
        client: { id: 'client', nickname: 'Bông' },
        programs: [
          {
            ...PROGRAM,
            curriculum: { ...PROGRAM.curriculum, templateId: 'tpl-custom-program' },
            sessions: [{ ...PROGRAM.sessions[0], moduleId: undefined }],
          },
        ],
        assignments: [],
      },
      isLoading: false,
      error: null,
    }
    renderPage()
    expect(screen.getByText(/toàn bộ kho bài tập/i)).toBeInTheDocument()
    expect(screen.getByText('Bản ghi suy nghĩ 7 cột')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Xem toàn bộ kho bài tập' })).toBeNull()
  })

  it('uses the textbook catalog and drops personal rows without table fields', () => {
    handoutsState.current = {
      data: {
        handouts: [
          PERSONAL_HANDOUT,
          { id: 'api-global', scope: 'global', title: 'Mô tả toàn cầu', fields: [] },
          { id: 'api-text-only', scope: 'personal', title: 'Chỉ có mô tả', fields: [] },
        ],
      },
    }
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Xem toàn bộ kho bài tập' }))
    expect(screen.getByText('Bản ghi suy nghĩ 7 cột')).toBeInTheDocument()
    expect(screen.getByText('Bản cá nhân ABC')).toBeInTheDocument()
    expect(screen.queryByText('Chỉ có mô tả')).toBeNull()
    expect(screen.queryByText('Mô tả toàn cầu')).toBeNull()
  })

  it('keeps the textbook catalog usable when the personal catalog fails', () => {
    const refetch = vi.fn()
    handoutsState.current = {
      data: undefined,
      error: new Error('mất kết nối'),
      refetch,
      isLoading: false,
    }
    renderPage()
    expect(screen.getByRole('alert')).toHaveTextContent('Không tải được kho bài cá nhân')
    fireEvent.click(screen.getByRole('button', { name: 'Xem toàn bộ kho bài tập' }))
    expect(screen.getByText('Bản ghi suy nghĩ 7 cột')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(refetch).toHaveBeenCalled()
  })

  it('previews the selected textbook table with inline structure editing', async () => {
    renderPage()
    await selectThoughtRecord()
    const preview = screen.getByRole('region', { name: 'Xem trước bảng bài tập' })
    expect(within(preview).getAllByRole('table').length).toBeGreaterThan(0)
    expect(within(preview).getAllByText(/Bản ghi nhận suy nghĩ/).length).toBeGreaterThan(0)
    // Cấu trúc sửa ngay trên bảng: nhãn cột và nút thêm dòng nằm trong bảng.
    expect(
      within(preview).getAllByRole('button', { name: /Thêm dòng vào/ }).length,
    ).toBeGreaterThan(0)
    expect(screen.getByLabelText('Hướng dẫn làm bài').value).toContain('Tình huống')
    expect(screen.getByRole('button', { name: 'Chọn hạn nộp' })).toBeInTheDocument()
    expect(screen.getByText('Tài liệu bài tập')).toBeInTheDocument()
    expect(screen.getByText('Tiêu chí chấm bài (tùy chọn)')).toBeInTheDocument()
  })

  it('never shows printed book page numbers in the library', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Xem toàn bộ kho bài tập' }))
    expect(screen.queryByText(/\(tr\./i)).toBeNull()
    expect(screen.queryByText(/tr\.\s?\d/i)).toBeNull()
  })

  it('persists the worksheet snapshot with the assignment for provenance', async () => {
    renderPage()
    await selectThoughtRecord()
    fireEvent.click(screen.getByRole('button', { name: 'Giao bài tập' }))

    await waitFor(() => expect(createExercise).toHaveBeenCalled())
    const [url, options] = createExercise.mock.calls.at(-1)
    expect(url).toBe('/exercises')
    expect(options.body.worksheetSnapshot).toMatchObject({
      handoutId: 'thought-record-7col',
      title: 'Bản ghi suy nghĩ 7 cột',
      catalogVersion: 1,
    })
    expect(options.body.worksheetSnapshot.fields).toHaveLength(7)
    expect(options.body.worksheetSnapshot.layout.tables.length).toBeGreaterThan(0)
    expect(options.body.sessionId).toBe('s1')
  })

  it('navigates back to the session after assigning', async () => {
    renderPage()
    await selectThoughtRecord()
    fireEvent.click(screen.getByRole('button', { name: 'Giao bài tập' }))
    expect(await screen.findByText('Trở lại buổi trị liệu')).toBeInTheDocument()
  })

  it('keeps a hand-written assignment free of any worksheet snapshot', async () => {
    renderPage()
    fireEvent.change(screen.getByLabelText('Tên bài tập'), { target: { value: 'Bài tập tự do' } })
    fireEvent.click(screen.getByRole('button', { name: 'Giao bài tập' }))

    await waitFor(() => expect(createExercise).toHaveBeenCalled())
    const [, options] = createExercise.mock.calls.at(-1)
    expect(options.body.worksheetSnapshot).toBeUndefined()
    expect(options.body.title).toBe('Bài tập tự do')
  })
})
