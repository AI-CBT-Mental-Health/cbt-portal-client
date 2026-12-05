import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientMoodPage } from './ClientMoodPage'

import { notify } from '@/components/ui/notify'

const mutateAsync = vi.fn()
const moodState = { data: { moods: [] }, isLoading: false, isError: false }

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
vi.mock('@/features/clinical/data/useClinical', () => ({
  useMoodLogs: () => moodState,
  useCreateMoodLog: () => ({ mutateAsync, isPending: false }),
}))

function isoDaysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const getSlider = () => screen.getByRole('slider', { name: 'Tâm trạng hôm nay' })
const pick = (key) => fireEvent.keyDown(getSlider(), { key })

describe('ClientMoodPage', () => {
  beforeEach(() => {
    notify.success.mockReset()
    notify.error.mockReset()
    mutateAsync.mockReset().mockResolvedValue({})
    moodState.data = { moods: [] }
    moodState.isLoading = false
    moodState.isError = false
  })

  it('chưa chọn tâm trạng thì chưa hiện ô ghi chú và nút lưu', () => {
    render(<ClientMoodPage />)
    expect(screen.getByRole('heading', { level: 1, name: 'Nhật ký tâm trạng' })).toBeInTheDocument()
    expect(getSlider()).toHaveAttribute('aria-valuetext', 'Chưa chọn')
    expect(getSlider()).not.toHaveAttribute('aria-valuenow')
    expect(screen.queryByLabelText(/Ghi chú/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Lưu/ })).not.toBeInTheDocument()
  })

  it('bàn phím chọn mức, hiện nhãn lớn và mở ô ghi chú', () => {
    render(<ClientMoodPage />)
    pick('ArrowRight')
    expect(getSlider()).toHaveAttribute('aria-valuenow', '3')
    expect(getSlider()).toHaveAttribute('aria-valuetext', 'Bình thường')
    expect(screen.getByLabelText(/Ghi chú/)).toBeInTheDocument()

    pick('ArrowRight')
    expect(getSlider()).toHaveAttribute('aria-valuetext', 'Tốt')
    pick('End')
    expect(getSlider()).toHaveAttribute('aria-valuetext', 'Rất tốt')
    pick('ArrowRight')
    expect(getSlider()).toHaveAttribute('aria-valuenow', '5')
    pick('Home')
    expect(getSlider()).toHaveAttribute('aria-valuetext', 'Rất tệ')
    pick('ArrowLeft')
    expect(getSlider()).toHaveAttribute('aria-valuenow', '1')
  })

  it('chạm vào thanh chọn đúng mức theo vị trí con trỏ', () => {
    render(<ClientMoodPage />)
    const slider = getSlider()
    const rail = slider.firstElementChild
    rail.getBoundingClientRect = () => ({ left: 0, width: 400, top: 0, height: 12 })

    fireEvent.pointerDown(slider, { clientX: 400, pointerId: 1 })
    expect(slider).toHaveAttribute('aria-valuetext', 'Rất tốt')

    fireEvent.pointerMove(slider, { clientX: 100, pointerId: 1 })
    expect(slider).toHaveAttribute('aria-valuetext', 'Tệ')

    fireEvent.pointerUp(slider, { pointerId: 1 })
    fireEvent.pointerMove(slider, { clientX: 400, pointerId: 1 })
    expect(slider).toHaveAttribute('aria-valuetext', 'Tệ')
  })

  it('lưu gửi đúng mức 1-5 và ghi chú đã cắt khoảng trắng, rồi xoá form', async () => {
    render(<ClientMoodPage />)
    pick('End')
    fireEvent.change(screen.getByLabelText(/Ghi chú/), {
      target: { value: '  Đi dạo buổi sáng  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Lưu "Rất tốt"/ }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(mutateAsync).toHaveBeenCalledWith({ mood: 5, note: 'Đi dạo buổi sáng' })
    await waitFor(() => expect(notify.success).toHaveBeenCalledWith('Đã ghi lại hôm nay.'))
    expect(screen.queryByLabelText(/Ghi chú/)).not.toBeInTheDocument()
    expect(getSlider()).toHaveAttribute('aria-valuetext', 'Chưa chọn')
  })

  it('ghi chú trống thì gửi note là undefined', async () => {
    render(<ClientMoodPage />)
    pick('ArrowRight')
    fireEvent.click(screen.getByRole('button', { name: /Lưu "Bình thường"/ }))
    await waitFor(() => expect(mutateAsync).toHaveBeenCalled())
    expect(mutateAsync).toHaveBeenCalledWith({ mood: 3, note: undefined })
  })

  it('lưu lỗi thì báo lỗi và giữ nguyên lựa chọn để thử lại', async () => {
    mutateAsync.mockRejectedValueOnce(new Error('Mất kết nối'))
    render(<ClientMoodPage />)
    pick('Home')
    pick('ArrowRight')
    fireEvent.click(screen.getByRole('button', { name: /Lưu "Tệ"/ }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('Mất kết nối'))
    expect(screen.getByLabelText(/Ghi chú/)).toBeInTheDocument()
    expect(getSlider()).toHaveAttribute('aria-valuetext', 'Tệ')
  })

  it('đổi thang 0-10 của BE về 1-5, đếm streak và vẽ quỹ đạo 7 ngày', () => {
    moodState.data = {
      moods: [
        { id: 'a', loggedOn: isoDaysAgo(0), mood: 10, note: 'Rất vui' },
        { id: 'b', loggedOn: isoDaysAgo(1), mood: 0, note: null },
        { id: 'c', loggedOn: isoDaysAgo(2), mood: 4, note: null },
      ],
    }
    render(<ClientMoodPage />)
    const history = screen.getByRole('list', { name: 'Những ngày đã qua' })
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

    const week = within(screen.getByRole('list', { name: 'Tâm trạng 7 ngày gần nhất' }))
    const days = week.getAllByRole('listitem')
    expect(days).toHaveLength(7)
    expect(days[6]).toHaveAccessibleName(/Rất tốt$/)
    expect(days[5]).toHaveAccessibleName(/Rất tệ$/)
    expect(days[0]).toHaveAccessibleName(/chưa ghi$/)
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
