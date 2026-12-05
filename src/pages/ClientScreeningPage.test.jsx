import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientScreeningPage } from './ClientScreeningPage'

import { notify } from '@/components/ui/notify'

const scoreGad7 = vi.fn()
const scorePhq9 = vi.fn()
const phqState = { data: { phq9: [] } }
const gadState = { data: { gad7: [] } }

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
  usePhq9History: () => phqState,
  useGad7History: () => gadState,
  useScoreGad7: () => ({ mutateAsync: scoreGad7, isPending: false }),
  useScorePhq9: () => ({ mutateAsync: scorePhq9, isPending: false }),
}))

function renderPage() {
  return render(
    <MemoryRouter>
      <ClientScreeningPage />
    </MemoryRouter>,
  )
}

const startScale = (label) =>
  fireEvent.click(screen.getByRole('button', { name: new RegExp(label) }))

/** Chọn đáp án thứ `optionIndex` rồi bấm nút tiếp theo (huỷ timer tự chuyển câu). */
function answerCurrent(optionIndex) {
  const group = screen.getByRole('radiogroup')
  fireEvent.click(within(group).getAllByRole('radio')[optionIndex])
  fireEvent.click(screen.getByRole('button', { name: /Tiếp tục|Xem lại/ }))
}

function answerAll(count, optionIndex) {
  for (let i = 0; i < count; i += 1) answerCurrent(optionIndex)
}

describe('ClientScreeningPage', () => {
  beforeEach(() => {
    notify.success.mockReset()
    notify.error.mockReset()
    scoreGad7.mockReset().mockResolvedValue({ score: 7, severity: { label: 'Nhẹ' } })
    scorePhq9
      .mockReset()
      .mockResolvedValue({ score: 12, severity: { label: 'Trung bình' }, crisis: false })
    phqState.data = { phq9: [] }
    gadState.data = { gad7: [] }
  })

  describe('kết quả gần nhất', () => {
    it('chưa có dữ liệu thì mời làm bài và ẩn mục tiến triển', () => {
      renderPage()
      expect(screen.getAllByText(/Bạn chưa làm bài này/)).toHaveLength(2)
      expect(screen.queryByRole('heading', { name: 'Tiến triển' })).not.toBeInTheDocument()
    })

    it('nút làm bài trong thẻ trống mở thẳng bài tương ứng', () => {
      renderPage()
      fireEvent.click(screen.getByRole('button', { name: 'Làm bài GAD-7' }))
      expect(screen.getByText('Câu 1 / 7')).toBeInTheDocument()
    })

    it('hiện điểm lớn, mức độ và thang mức độ của lần đo gần nhất', () => {
      phqState.data = { phq9: [{ id: 'p1', score: 6, assessedAt: '2026-10-20T08:00:00Z' }] }
      gadState.data = { gad7: [{ id: 'g1', score: 16, assessedAt: '2026-10-20T08:00:00Z' }] }
      renderPage()
      expect(
        screen.getByRole('img', { name: /Thang mức độ PHQ-9: 6 trên 27, mức Nhẹ/ }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('img', { name: /Thang mức độ GAD-7: 16 trên 21, mức Trung bình nặng/ }),
      ).toBeInTheDocument()
      expect(screen.getByText('Trung bình nặng')).toBeInTheDocument()
    })

    it('so sánh với lần đo trước bằng một câu dễ hiểu', () => {
      phqState.data = {
        phq9: [
          { id: 'p2', score: 8, assessedAt: '2026-10-20T08:00:00Z' },
          { id: 'p1', score: 14, assessedAt: '2026-10-06T08:00:00Z' },
        ],
      }
      renderPage()
      expect(screen.getAllByText('Giảm 6 điểm so với lần trước').length).toBeGreaterThan(0)
    })

    it('cờ crisis dẫn tới trang hỗ trợ khẩn cấp', () => {
      phqState.data = {
        phq9: [{ id: 'p1', score: 18, crisis: true, assessedAt: '2026-10-20T08:00:00Z' }],
      }
      renderPage()
      expect(screen.getByRole('link', { name: 'Cần hỗ trợ ngay' })).toHaveAttribute(
        'href',
        '/client/crisis-support',
      )
    })
  })

  describe('tiến triển', () => {
    it('chỉ hiện khi có từ 2 lần đo và vẽ biểu đồ với đủ điểm', () => {
      phqState.data = {
        phq9: [
          { id: 'p2', score: 8, assessedAt: '2026-10-20T08:00:00Z' },
          { id: 'p1', score: 14, assessedAt: '2026-10-06T08:00:00Z' },
        ],
      }
      renderPage()
      expect(screen.getByRole('heading', { name: 'Tiến triển' })).toBeInTheDocument()
      expect(screen.getByRole('img', { name: /Biểu đồ điểm PHQ-9.*14, 8/ })).toBeInTheDocument()
    })

    it('không hiện bộ chuyển thang khi chỉ một thang đủ dữ liệu', () => {
      phqState.data = {
        phq9: [
          { id: 'p2', score: 8, assessedAt: '2026-10-20T08:00:00Z' },
          { id: 'p1', score: 14, assessedAt: '2026-10-06T08:00:00Z' },
        ],
      }
      renderPage()
      expect(screen.queryByRole('tablist', { name: 'Chọn thang đo' })).not.toBeInTheDocument()
    })

    it('đổi thang bằng bộ chuyển khi cả hai đều đủ dữ liệu', () => {
      phqState.data = {
        phq9: [
          { id: 'p2', score: 8, assessedAt: '2026-10-20T08:00:00Z' },
          { id: 'p1', score: 14, assessedAt: '2026-10-06T08:00:00Z' },
        ],
      }
      gadState.data = {
        gad7: [
          { id: 'g2', score: 12, assessedAt: '2026-10-20T08:00:00Z' },
          { id: 'g1', score: 9, assessedAt: '2026-10-06T08:00:00Z' },
        ],
      }
      renderPage()
      expect(screen.getByRole('img', { name: /Biểu đồ điểm PHQ-9/ })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('tab', { name: /GAD-7/ }))
      expect(screen.getByRole('img', { name: /Biểu đồ điểm GAD-7.*9, 12/ })).toBeInTheDocument()
      expect(screen.getByText('Tăng 3 điểm so với lần đo đầu tiên')).toBeInTheDocument()
    })
  })

  describe('làm bài từng câu một', () => {
    it('danh sách bắt đầu liệt kê cả hai bài với số câu', () => {
      renderPage()
      expect(screen.getByRole('button', { name: /PHQ-9 · Trầm cảm.*9 câu/ })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /GAD-7 · Lo âu.*7 câu/ })).toBeInTheDocument()
    })

    it('hiện một câu mỗi lần và khoá nút tiếp tục tới khi chọn đáp án', () => {
      renderPage()
      startScale('GAD-7 · Lo âu')
      expect(screen.getByText('Câu 1 / 7')).toBeInTheDocument()
      expect(screen.getAllByRole('radiogroup')).toHaveLength(1)
      expect(screen.getByRole('button', { name: 'Tiếp tục' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Quay lại' })).toBeDisabled()

      fireEvent.click(within(screen.getByRole('radiogroup')).getAllByRole('radio')[2])
      expect(screen.getByRole('button', { name: 'Tiếp tục' })).toBeEnabled()
    })

    it('tự chuyển sang câu sau sau khi chọn đáp án', async () => {
      renderPage()
      startScale('GAD-7 · Lo âu')
      fireEvent.click(within(screen.getByRole('radiogroup')).getAllByRole('radio')[1])
      await waitFor(() => expect(screen.getByText('Câu 2 / 7')).toBeInTheDocument())
    })

    it('quay lại vẫn giữ đáp án đã chọn', () => {
      renderPage()
      startScale('GAD-7 · Lo âu')
      answerCurrent(2)
      expect(screen.getByText('Câu 2 / 7')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }))
      expect(screen.getByText('Câu 1 / 7')).toBeInTheDocument()
      const radios = within(screen.getByRole('radiogroup')).getAllByRole('radio')
      expect(radios[2]).toHaveAttribute('aria-checked', 'true')
    })

    it('thanh tiến độ đếm theo số câu đã qua', () => {
      renderPage()
      startScale('GAD-7 · Lo âu')
      const bar = () => screen.getByRole('progressbar', { name: 'Tiến độ làm bài' })
      expect(bar()).toHaveAttribute('aria-valuenow', '0')
      answerCurrent(0)
      expect(bar()).toHaveAttribute('aria-valuenow', '1')
    })

    it('trả lời đủ thì vào màn xem lại rồi lưu 7 đáp án GAD-7', async () => {
      renderPage()
      startScale('GAD-7 · Lo âu')
      answerAll(7, 3)
      expect(screen.getByText('Hoàn tất')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Lưu kết quả GAD-7' }))

      await waitFor(() => expect(scoreGad7).toHaveBeenCalledTimes(1))
      const { answers } = scoreGad7.mock.calls[0][0]
      expect(Object.keys(answers)).toHaveLength(7)
      expect(Object.values(answers).every((v) => v === 3)).toBe(true)
      await waitFor(() => expect(notify.success).toHaveBeenCalledWith('GAD-7: 7/21 — Nhẹ'))
      await waitFor(() =>
        expect(screen.getByRole('button', { name: /GAD-7 · Lo âu/ })).toBeInTheDocument(),
      )
    })

    it('PHQ-9 có 9 câu', () => {
      renderPage()
      startScale('PHQ-9 · Trầm cảm')
      expect(screen.getByText('Câu 1 / 9')).toBeInTheDocument()
    })

    it('"Để sau" thoát về danh sách mà không gửi gì', () => {
      renderPage()
      startScale('PHQ-9 · Trầm cảm')
      fireEvent.click(screen.getByRole('button', { name: 'Để sau' }))
      expect(screen.getByRole('button', { name: /PHQ-9 · Trầm cảm/ })).toBeInTheDocument()
      expect(scorePhq9).not.toHaveBeenCalled()
    })
  })

  describe('an toàn và lỗi', () => {
    it('câu 9 PHQ-9 trả lời > 0 hiện lời nhắn hỗ trợ và không tự chuyển câu', async () => {
      renderPage()
      startScale('PHQ-9 · Trầm cảm')
      answerAll(8, 0)
      expect(screen.getByText('Câu 9 / 9')).toBeInTheDocument()
      fireEvent.click(within(screen.getByRole('radiogroup')).getAllByRole('radio')[1])
      expect(screen.getByRole('note')).toHaveTextContent(/Bạn không đơn độc/)
      expect(screen.getByRole('link', { name: /Xem các cách nhận hỗ trợ/ })).toHaveAttribute(
        'href',
        '/client/crisis-support',
      )
      await new Promise((r) => setTimeout(r, 300))
      expect(screen.getByText('Câu 9 / 9')).toBeInTheDocument()
    })

    it('câu 9 trả lời "Không có" thì không hiện lời nhắn', () => {
      renderPage()
      startScale('PHQ-9 · Trầm cảm')
      answerAll(8, 0)
      fireEvent.click(within(screen.getByRole('radiogroup')).getAllByRole('radio')[0])
      expect(screen.queryByRole('note')).not.toBeInTheDocument()
    })

    it('PHQ-9 có crisis thì báo thêm cảnh báo khẩn', async () => {
      scorePhq9.mockResolvedValueOnce({ score: 20, severity: { label: 'Nặng' }, crisis: true })
      renderPage()
      startScale('PHQ-9 · Trầm cảm')
      answerAll(9, 1)
      fireEvent.click(screen.getByRole('button', { name: 'Lưu kết quả PHQ-9' }))
      await waitFor(() =>
        expect(notify.error).toHaveBeenCalledWith(
          'Câu 9 cho thấy ý nghĩ tự hại. Hãy liên hệ đường dây 115/111.',
        ),
      )
    })

    it('lưu lỗi thì báo lỗi và ở lại màn xem lại để thử lại', async () => {
      scoreGad7.mockRejectedValueOnce(new Error('Máy chủ bận'))
      renderPage()
      startScale('GAD-7 · Lo âu')
      answerAll(7, 0)
      fireEvent.click(screen.getByRole('button', { name: 'Lưu kết quả GAD-7' }))
      await waitFor(() => expect(notify.error).toHaveBeenCalledWith('Máy chủ bận'))
      expect(screen.getByRole('button', { name: 'Lưu kết quả GAD-7' })).toBeEnabled()
    })
  })
})
