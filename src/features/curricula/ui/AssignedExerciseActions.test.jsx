import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AssignedExerciseActions } from './AssignedExerciseActions'

import { notify } from '@/components/ui/notify'

/**
 * Test cho `AssignedExerciseActions` — thao tác sửa / xoá bài tập đã giao.
 *
 * Hợp đồng API kỳ vọng (xem `api-cbt-portal-client/src/modules/exercises/presentation/exercises.routes.ts`):
 *  - `PATCH /api/v1/exercises/:id` — body `{ title, description, dueDate }` → trả bài tập đã cập nhật.
 *  - `DELETE /api/v1/exercises/:id` — xoá mềm → 204.
 *
 * Cache liên quan: `['learning']` (danh sách bài của bệnh nhân trong
 * `GET sessions/learning/:clientId`), `['exercises']`, `['homework']`.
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

/**
 * QueryClient dùng chung cho mọi lần render trong 1 test — `rerender` phải
 * dùng **cùng** client, nếu không component bị remount và test mất ý nghĩa.
 */
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
})

function open(props = {}) {
  return render(
    <QueryClientProvider client={queryClient}>
      <AssignedExerciseActions exercise={EXERCISE} {...props} />
    </QueryClientProvider>,
  )
}

/**
 * Render lại với object `exercise` **mới** — mô phỏng parent re-render do
 * query `['learning']` refetch (mỗi 15s) trả về object mới.
 */
function rerenderWithNewExercise(rerender) {
  rerender(
    <QueryClientProvider client={queryClient}>
      <AssignedExerciseActions exercise={{ ...EXERCISE }} />
    </QueryClientProvider>,
  )
}

/** Mở hộp thoại sửa và điền form. */
async function openEditDialog() {
  fireEvent.click(screen.getByRole('button', { name: 'Sửa bài tập' }))
  await screen.findByRole('dialog')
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
    expect(screen.getByRole('button', { name: 'Sửa bài tập' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Xoá bài tập' })).toBeInTheDocument()
  })

  it('không render gì khi không có bài tập', () => {
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <AssignedExerciseActions exercise={null} />
      </QueryClientProvider>,
    )
    expect(container).toBeEmptyDOMElement()
  })
})

describe('AssignedExerciseActions — sửa bài tập', () => {
  beforeEach(() => {
    request.mockReset()
    invalidateQueries.mockReset()
    notify.success.mockReset()
    notify.error.mockReset()
    invalidateQueries.mockResolvedValue(undefined)
  })

  it('mở hộp thoại sửa với tiêu đề, hướng dẫn và hạn nộp hiện tại', async () => {
    open()
    await openEditDialog()

    expect(screen.getByLabelText(/Tiêu đề bài tập/)).toHaveValue('Thought Record 7-cột')
    expect(screen.getByLabelText(/Hướng dẫn cho bệnh nhân/)).toHaveValue('Điền hằng ngày')
    expect(screen.getByRole('button', { name: 'Chọn hạn nộp' })).toHaveTextContent('10/12/2026')
  })

  it('gửi PATCH với title, description và dueDate đã sửa', async () => {
    request.mockResolvedValue(EXERCISE)
    open()
    await openEditDialog()

    fireEvent.change(screen.getByLabelText(/Tiêu đề bài tập/), {
      target: { value: 'ABC — đã sửa' },
    })
    fireEvent.change(screen.getByLabelText(/Hướng dẫn cho bệnh nhân/), {
      target: { value: 'Điền 3 cột' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith('/exercises/ex-1', {
        method: 'PATCH',
        body: {
          title: 'ABC — đã sửa',
          description: 'Điền 3 cột',
          dueDate: '2026-12-10',
        },
      }),
    )
  })

  it('gửi PATCH với dueDate null khi xoá hạn nộp', async () => {
    request.mockResolvedValue(EXERCISE)
    open()
    await openEditDialog()

    // Nút "Xóa ngày đã chọn" nằm trong popover của DatePicker → mở popover trước.
    fireEvent.click(screen.getByRole('button', { name: 'Chọn hạn nộp' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Xóa ngày đã chọn' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith('/exercises/ex-1', {
        method: 'PATCH',
        body: {
          title: 'Thought Record 7-cột',
          description: 'Điền hằng ngày',
          dueDate: null,
        },
      }),
    )
  })

  it('không mất nội dung đang gõ khi bài tập được refetch (parent render lại)', async () => {
    request.mockResolvedValue(EXERCISE)
    const { rerender } = open()
    await openEditDialog()

    fireEvent.change(screen.getByLabelText(/Tiêu đề bài tập/), {
      target: { value: 'Tiêu đề đang gõ dở' },
    })

    // Parent render lại với object `exercise` mới (query ['learning'] refetch
    // mỗi 15s) → effect phụ thuộc `exercise` sẽ nạp lại form và xoá tiến độ.
    rerenderWithNewExercise(rerender)

    expect(screen.getByLabelText(/Tiêu đề bài tập/)).toHaveValue('Tiêu đề đang gõ dở')
  })

  it('nạp lại giá trị mới nhất mỗi khi mở lại hộp thoại sửa', async () => {
    request.mockResolvedValue(EXERCISE)
    open()
    await openEditDialog()
    fireEvent.change(screen.getByLabelText(/Tiêu đề bài tập/), {
      target: { value: 'Tiêu đề đã gõ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await openEditDialog()
    expect(screen.getByLabelText(/Tiêu đề bài tập/)).toHaveValue('Thought Record 7-cột')
  })

  it('vô hiệu hoá cache bài tập liên quan sau khi sửa thành công', async () => {
    request.mockResolvedValue(EXERCISE)
    open()
    await openEditDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => expect(notify.success).toHaveBeenCalledWith(expect.any(String)))
    for (const key of [['learning'], ['exercises'], ['homework']]) {
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: key })
    }
  })

  it('không cho lưu khi tiêu đề trống', async () => {
    open()
    await openEditDialog()

    fireEvent.change(screen.getByLabelText(/Tiêu đề bài tập/), { target: { value: '   ' } })
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled()
  })

  it('hiện lỗi và giữ hộp thoại mở khi PATCH thất bại', async () => {
    request.mockRejectedValue(new Error('Không có quyền sửa bài tập này'))
    open()
    await openEditDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() =>
      expect(notify.error).toHaveBeenCalledWith('Không có quyền sửa bài tập này'),
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(invalidateQueries).not.toHaveBeenCalled()
  })

  it('khoá nút lưu và nút huỷ khi đang gọi API', async () => {
    let resolve
    request.mockReturnValue(
      new Promise((r) => {
        resolve = r
      }),
    )
    open()
    await openEditDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => expect(screen.getByRole('button', { name: 'Đang lưu…' })).toBeDisabled())
    resolve(EXERCISE)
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
    for (const key of [['learning'], ['exercises'], ['homework']]) {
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
      expect(screen.getByRole('button', { name: 'Sửa bài tập' })).toBeEnabled()
      fireEvent.click(screen.getByRole('button', { name: 'Xoá bài tập' }))
      expect(await screen.findByRole('dialog')).toHaveTextContent('Lịch sử bài nộp vẫn được lưu')
      fireEvent.click(screen.getByRole('button', { name: 'Xác nhận xoá bài tập' }))
      await waitFor(() =>
        expect(request).toHaveBeenCalledWith('/exercises/ex-1', { method: 'DELETE' }),
      )
    },
  )
})
