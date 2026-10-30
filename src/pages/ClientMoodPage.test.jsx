import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientMoodPage } from './ClientMoodPage'

const push = vi.fn()
const mutateAsync = vi.fn()
const moodState = { data: { moods: [] }, isLoading: false, isError: false }

vi.mock('@/app/providers/toastStore', () => ({
  useToastStore: (selector) => selector({ push }),
}))
vi.mock('@/features/clinical/data/useClinical', () => ({
  useMoodLogs: () => moodState,
  useCreateMoodLog: () => ({ mutateAsync, isPending: false }),
}))

function isoDaysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

describe('ClientMoodPage', () => {
  beforeEach(() => {
    push.mockReset()
    mutateAsync.mockReset().mockResolvedValue({})
    moodState.data = { moods: [] }
    moodState.isLoading = false
    moodState.isError = false
  })

  it('chưa chọn tâm trạng thì chưa hiện ô ghi chú và nút lưu', () => {
    render(<ClientMoodPage />)
    expect(screen.getByRole('heading', { level: 1, name: 'Nhật ký tâm trạng' })).toBeInTheDocument()
    expect(screen.queryByLabelText(/Ghi chú/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Lưu/ })).not.toBeInTheDocument()
  })

  it('chọn tâm trạng đánh dấu aria-pressed và mở ô ghi chú; bấm lại thì bỏ chọn', () => {
    render(<ClientMoodPage />)
    const good = screen.getByRole('button', { name: /Tốt/, pressed: false })
    fireEvent.click(good)
    expect(screen.getByRole('button', { name: /Tốt/, pressed: true })).toBeInTheDocument()
    expect(screen.getByLabelText(/Ghi chú/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Tốt/, pressed: true }))
    expect(screen.queryByLabelText(/Ghi chú/)).not.toBeInTheDocument()
  })

  it('lưu gửi đúng mức 1-5 và ghi chú đã cắt khoảng trắng, rồi xoá form', async () => {
    render(<ClientMoodPage />)
    fireEvent.click(screen.getByRole('button', { name: /Rất tốt/ }))
    fireEvent.change(screen.getByLabelText(/Ghi chú/), {
      target: { value: '  Đi dạo buổi sáng  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Lưu "Rất tốt"/ }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(mutateAsync).toHaveBeenCalledWith({ mood: 5, note: 'Đi dạo buổi sáng' })
    await waitFor(() => expect(push).toHaveBeenCalledWith('success', 'Đã ghi lại hôm nay.'))
    expect(screen.queryByLabelText(/Ghi chú/)).not.toBeInTheDocument()
  })

  it('ghi chú trống thì gửi note là undefined', async () => {
    render(<ClientMoodPage />)
    fireEvent.click(screen.getByRole('button', { name: /Bình thường/ }))
    fireEvent.click(screen.getByRole('button', { name: /Lưu "Bình thường"/ }))
    await waitFor(() => expect(mutateAsync).toHaveBeenCalled())
    expect(mutateAsync).toHaveBeenCalledWith({ mood: 3, note: undefined })
  })

  it('lưu lỗi thì báo lỗi và giữ nguyên lựa chọn để thử lại', async () => {
    mutateAsync.mockRejectedValueOnce(new Error('Mất kết nối'))
    render(<ClientMoodPage />)
    fireEvent.click(screen.getByRole('button', { name: /Tệ/, pressed: false }))
    fireEvent.click(screen.getByRole('button', { name: /Lưu "Tệ"/ }))
    await waitFor(() => expect(push).toHaveBeenCalledWith('error', 'Mất kết nối'))
    expect(screen.getByLabelText(/Ghi chú/)).toBeInTheDocument()
  })

  it('đổi thang 0-10 của BE về emoji 1-5 và đếm streak', () => {
    moodState.data = {
      moods: [
        { id: 'a', loggedOn: isoDaysAgo(0), mood: 10, note: 'Rất vui' },
        { id: 'b', loggedOn: isoDaysAgo(1), mood: 0, note: null },
        { id: 'c', loggedOn: isoDaysAgo(2), mood: 4, note: null },
      ],
    }
    render(<ClientMoodPage />)
    const history = screen.getByRole('list')
    const items = within(history).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(within(items[0]).getByRole('img', { name: 'Rất tốt' })).toBeInTheDocument()
    expect(within(items[1]).getByRole('img', { name: 'Rất tệ' })).toBeInTheDocument()
    expect(within(items[0]).getByText('Hôm nay')).toBeInTheDocument()
    expect(within(items[1]).getByText('Hôm qua')).toBeInTheDocument()
    expect(within(items[0]).getByText('Rất vui')).toBeInTheDocument()

    const stats = screen.getByRole('region', { name: 'Thống kê' })
    expect(within(stats).getByText('ngày đã ghi').previousSibling).toHaveTextContent('3')
    expect(within(stats).getByText('ngày liên tiếp').previousSibling).toHaveTextContent('3')
  })

  it('có trạng thái tải, lỗi và rỗng riêng', () => {
    moodState.isLoading = true
    const { rerender } = render(<ClientMoodPage />)
    expect(screen.getByText('Đang tải…')).toBeInTheDocument()

    moodState.isLoading = false
    moodState.isError = true
    rerender(<ClientMoodPage />)
    expect(screen.getByRole('alert')).toHaveTextContent('Không tải được lịch sử')

    moodState.isError = false
    rerender(<ClientMoodPage />)
    expect(screen.getByText('Chưa có ngày nào.')).toBeInTheDocument()
  })
})
