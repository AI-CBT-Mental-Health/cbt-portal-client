import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AssignedExerciseActions } from './AssignedExerciseActions'

import { notify } from '@/components/ui/notify'

/**
 * Test cho `AssignedExerciseActions` — thao tác sửa / xoá bài tập đã giao.
 *
 * ## Vì sao "Sửa" là link chứ không phải hộp thoại
 *
 * Đề bài nằm phần lớn ở bảng worksheet, mà hộp thoại không đủ chỗ. Nút sửa
 * điều hướng sang `AssignmentEditorPage` (`/assignments/:id/edit`), nên test
 * kiểm `href` chứ không mở form tại chỗ.
 *
 * ## Xoá vẫn là hộp thoại xác nhận
 *
 * Hợp đồng API (xem `exercises.routes.ts`):
 *  - `DELETE /api/v1/exercises/:id` — xoá mềm → `{ deleted: true }`.
 *
 * Cache liên quan: `['learning']`, `['exercises']`, `['homework']`,
 * `['exercise-work']`.
 */

const request = vi.hoisted(() => vi.fn())
vi.mock('@/core/http/httpClient', () => ({ apiFetch: request }))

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

const invalidateQueries = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, useQueryClient: () => ({ invalidateQueries }) }
})

const EXERCISE = {
  id: 'ex-1',
  title: 'Thought Record 7-cột',
  description: 'Điền hằng ngày',
  dueDate: '2026-12-10',
  status: 'assigned',
  sessionId: 's1',
}

const EDIT_HREF = '/therapist/clients/c1/courses/cur1/assignments/ex-1/edit?sessionNumber=1'

/**
 * QueryClient dùng chung cho mọi lần render trong 1 test — `rerender` phải
 * dùng **cùng** client, nếu không component bị remount và test mất ý nghĩa.
 */
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
})

function open({ exercise = EXERCISE, editHref = EDIT_HREF } = {}) {
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <AssignedExerciseActions exercise={exercise} editHref={editHref} />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('AssignedExerciseActions — render', () => {
  beforeEach(() => {
    request.mockReset()
    invalidateQueries.mockReset()
    notify.success.mockReset()
    notify.error.mockReset()
    invalidateQueries.mockResolvedValue(undefined)
  })

  it('hiện nút sửa và nút xoá', () => {
    open()
    expect(screen.getByRole('link', { name: /Sửa chi tiết bài tập/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Xoá bài tập' })).toBeInTheDocument()
  })

  it('nút sửa trỏ tới trang sửa chi tiết bài tập', () => {
    open()
    expect(screen.getByRole('link', { name: /Sửa chi tiết bài tập/ })).toHaveAttribute(
      'href',
      EDIT_HREF,
    )
  })

  it('ẩn nút sửa khi không có link (chế độ chỉ xem)', () => {
    open({ editHref: null })
    expect(screen.queryByRole('link', { name: /Sửa/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Xoá bài tập' })).toBeInTheDocument()
  })

  it('không render gì khi không có bài tập', () => {
    const { container } = render(
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient()}>
          <AssignedExerciseActions exercise={null} editHref={EDIT_HREF} />
        </QueryClientProvider>
      </MemoryRouter>,
    )
    expect(container).toBeEmptyDOMElement()
  })
})

describe('AssignedExerciseActions — xoá bài tập', () => {
  beforeEach(() => {
    request.mockReset()
    invalidateQueries.mockReset()
    notify.success.mockReset()
    notify.error.mockReset()
    invalidateQueries.mockResolvedValue(undefined)
  })

  it('mở hộp thoại xác nhận trước khi xoá', async () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Xoá bài tập' }))

    const dialog = await screen.findByRole('dialog')
    expect(dialog.textContent).toContain('Thought Record 7-cột')
  })

  it('gửi DELETE tới /exercises/:id khi xác nhận', async () => {
    request.mockResolvedValue(undefined)
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Xoá bài tập' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận xoá bài tập' }))

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith('/exercises/ex-1', { method: 'DELETE' }),
    )
  })

  it('không gọi API khi huỷ xác nhận', async () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Xoá bài tập' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Huỷ' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(request).not.toHaveBeenCalled()
  })

  it('vô hiệu hoá cache bài tập liên quan sau khi xoá thành công', async () => {
    request.mockResolvedValue(undefined)
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Xoá bài tập' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận xoá bài tập' }))

    await waitFor(() => expect(notify.success).toHaveBeenCalledWith(expect.any(String)))
    for (const key of [['learning'], ['exercises'], ['homework'], ['exercise-work']]) {
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: key })
    }
  })

  it('hiện lỗi khi DELETE thất bại và không vô hiệu hoá cache', async () => {
    request.mockRejectedValue(new Error('Bài tập đã được chấm, không thể xoá'))
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Xoá bài tập' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận xoá bài tập' }))

    await waitFor(() =>
      expect(notify.error).toHaveBeenCalledWith('Bài tập đã được chấm, không thể xoá'),
    )
    expect(invalidateQueries).not.toHaveBeenCalled()
  })
})

describe('AssignedExerciseActions — trạng thái bài tập đã chấm', () => {
  beforeEach(() => {
    request.mockReset()
    invalidateQueries.mockReset()
    notify.success.mockReset()
    notify.error.mockReset()
  })

  it.each(['submitted', 'graded'])(
    'cho xoá mềm bài %s và giải thích lịch sử vẫn được giữ',
    async (status) => {
      request.mockResolvedValue({ deleted: true, id: EXERCISE.id })
      open({ exercise: { ...EXERCISE, status, gradeScore: 80 } })

      expect(screen.getByRole('button', { name: 'Xoá bài tập' })).toBeEnabled()
      expect(screen.getByRole('link', { name: /Sửa chi tiết bài tập/ })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Xoá bài tập' }))
      expect(await screen.findByRole('dialog')).toHaveTextContent('Lịch sử bài nộp vẫn được lưu')
      fireEvent.click(screen.getByRole('button', { name: 'Xác nhận xoá bài tập' }))
      await waitFor(() =>
        expect(request).toHaveBeenCalledWith('/exercises/ex-1', { method: 'DELETE' }),
      )
    },
  )
})
