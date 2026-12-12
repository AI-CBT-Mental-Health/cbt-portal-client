import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useSearchParams } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { AssignmentCalendar } from './AssignmentCalendar'

const assignments = [
  { id: 'a', title: 'Nhật ký cảm xúc', dueDate: '2026-11-30', status: 'assigned' },
  { id: 'b', title: 'Thư giãn', dueDate: '2026-11-29', status: 'submitted' },
  {
    id: 'c',
    title: 'Không hạn',
    dueDate: null,
    status: 'assigned',
    createdAt: '2026-11-29T09:15:00.000Z',
  },
]

function open(entries = ['/?date=2026-11-29'], items = assignments) {
  return render(
    <MemoryRouter initialEntries={entries}>
      <Routes>
        <Route path="/" element={<AssignmentCalendar assignments={items} />} />
        <Route path="/client/assignments/:exerciseId/work" element={<BackLinkEcho />} />
      </Routes>
    </MemoryRouter>,
  )
}

/** Trang làm bài giả: in lại query string để test đọc `from`. */
function BackLinkEcho() {
  const [params] = useSearchParams()
  return <p>Trang làm bài riêng · from={params.get('from')}</p>
}

const CALENDAR = { name: 'Lịch bài tập' }
const switchTo = (label) =>
  fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: label }))

describe('AssignmentCalendar', () => {
  it('tóm tắt số bài đã nộp và quy ước mốc thời gian', () => {
    open()
    expect(screen.getByText(/1\/3 bài đã nộp/)).toBeInTheDocument()
    expect(screen.getByText(/Bài có hạn nằm ở ngày hạn/)).toBeInTheDocument()
  })

  it('bài có hạn nộp nằm trên lưới tháng', () => {
    open()
    expect(
      within(screen.getByRole('region', CALENDAR)).getByText('Nhật ký cảm xúc · Chưa nộp'),
    ).toBeInTheDocument()
  })

  it('đặt bài không có hạn nộp lên lịch theo ngày giao', () => {
    open()
    // Nằm trên lưới tháng, cùng dạng khối sự kiện với bài có hạn.
    expect(screen.getByText('Không hạn · Chưa nộp')).toBeInTheDocument()
  })

  it('dùng chung lưới tuần với lịch hẹn: có cột giờ và ngày của tuần đang xem', () => {
    open()
    switchTo('Tuần')
    expect(screen.getByRole('region', { name: 'Lịch bài tập theo tuần' })).toBeInTheDocument()
    expect(screen.getByText('Tuần 23-29/11/2026')).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Lịch bài tập theo tuần' })).getByText('09:00'),
    ).toBeInTheDocument()
    // Lịch của người bệnh là chỉ xem: không có ô "Tạo buổi hẹn".
    expect(screen.queryByLabelText(/Tạo buổi hẹn/)).not.toBeInTheDocument()
  })

  it('chế độ Ngày hiện đúng bài của ngày, kèm nhãn mốc', () => {
    open()
    switchTo('Ngày')
    expect(screen.getByRole('region', { name: 'Lịch bài tập theo ngày' })).toBeInTheDocument()
    expect(screen.getByText('Không hạn · Chưa nộp')).toBeInTheDocument()
    expect(screen.getByText('Thư giãn · Đã nộp')).toBeInTheDocument()
    // Bài có hạn 30/11 không thuộc ngày 29/11.
    expect(screen.queryByText('Nhật ký cảm xúc · Chưa nộp')).not.toBeInTheDocument()
  })

  it('chế độ Danh sách gom bài theo ngày', () => {
    open()
    switchTo('Danh sách')
    expect(screen.getByRole('region', { name: 'Danh sách bài tập' })).toBeInTheDocument()
    expect(screen.getByText(/29/)).toBeInTheDocument()
    expect(screen.getByText('Thư giãn · Đã nộp')).toBeInTheDocument()
  })

  it('mở bài tập ở trang làm bài riêng thay vì nhúng worksheet vào lịch', () => {
    open()
    fireEvent.click(screen.getByText('Nhật ký cảm xúc · Chưa nộp'))
    expect(screen.getByText(/Trang làm bài riêng/)).toBeInTheDocument()
  })

  it('mang theo vị trí lịch đang xem để quay lại đúng chỗ', () => {
    open(['/?tab=calendar&cview=week&date=2026-11-30&cfilter=pending'])
    fireEvent.click(screen.getByText('Nhật ký cảm xúc · Chưa nộp'))
    // `from` chính là URL hiện tại của trang lịch → quay lại đúng tuần, đúng
    // ngày, đúng bộ lọc thay vì về tháng hiện tại.
    expect(screen.getByText(/Trang làm bài riêng/)).toHaveTextContent(
      'from=/?tab=calendar&cview=week&date=2026-11-30&cfilter=pending',
    )
  })

  it('bấm bài trong lưới tuần cũng mở trang làm bài riêng', () => {
    open()
    switchTo('Tuần')
    fireEvent.click(screen.getByText('Không hạn · Chưa nộp'))
    expect(screen.getByText(/Trang làm bài riêng/)).toBeInTheDocument()
  })

  it('lọc chỉ còn bài đã nộp', () => {
    open()
    fireEvent.click(screen.getByRole('combobox', { name: 'Trạng thái bài tập' }))
    fireEvent.click(screen.getByRole('option', { name: 'Đã nộp / đã chấm' }))
    expect(screen.getByText('Thư giãn · Đã nộp')).toBeInTheDocument()
    expect(screen.queryByText('Nhật ký cảm xúc · Chưa nộp')).not.toBeInTheDocument()
  })

  it('giữ đúng khung lịch khi danh sách rỗng', () => {
    open(['/?date=2026-11-29'], [])
    expect(screen.getByRole('region', CALENDAR)).toBeInTheDocument()
    expect(screen.getByText('Chưa có bài tập được giao.')).toBeInTheDocument()
  })
})
