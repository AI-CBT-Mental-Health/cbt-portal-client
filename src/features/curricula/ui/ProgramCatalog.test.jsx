import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import {
  ProgramCatalog,
  ProgramOverview,
  AppointmentCatalog,
  CancellationInfo,
} from './ProgramCatalog'

const programs = [
  {
    curriculum: { id: 'a', title: 'Chăm sóc lo âu', summary: 'Thư giãn' },
    enrollment: { id: 'ea', status: 'active', progress: 50 },
    sessions: [{}, {}],
    appointments: [
      {
        id: 'past',
        status: 'completed',
        scheduledAt: '2020-01-01',
        durationMin: 50,
        sessionNumber: 1,
      },
      {
        id: 'next',
        status: 'scheduled',
        scheduledAt: '2099-01-01',
        durationMin: 50,
        sessionNumber: 2,
      },
    ],
  },
  {
    curriculum: { id: 'b', title: 'Nhận diện cảm xúc' },
    enrollment: { id: 'eb', status: 'completed', progress: 100 },
    sessions: [{}],
    appointments: [],
  },
]
function allDates() {
  fireEvent.click(screen.getByRole('button', { name: 'Khoảng thời gian' }))
  fireEvent.click(screen.getByRole('button', { name: 'Tất cả', exact: true }))
}
function mount(component) {
  return render(<MemoryRouter>{component}</MemoryRouter>)
}
describe('program catalog', () => {
  it('searches descriptions and clears filters, with cancel separate from the link', () => {
    const onCancel = vi.fn()
    mount(
      <ProgramCatalog programs={programs} base="/client/sessions" canCancel onCancel={onCancel} />,
    )
    fireEvent.change(screen.getByRole('textbox', { name: 'Tìm chương trình' }), {
      target: { value: 'Thư giãn' },
    })
    expect(screen.getByRole('heading', { name: 'Chăm sóc lo âu' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Nhận diện cảm xúc' })).toBeNull()
    const cancel = screen.getByRole('button', { name: 'Hủy chương trình' })
    expect(cancel.closest('a')).toBeNull()
    fireEvent.click(cancel)
    expect(onCancel).toHaveBeenCalledWith(
      expect.objectContaining({ enrollment: programs[0].enrollment }),
    )
    fireEvent.change(screen.getByRole('textbox', { name: 'Tìm chương trình' }), {
      target: { value: 'không tồn tại' },
    })
    expect(screen.getByText('Không tìm thấy chương trình phù hợp.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }))
    expect(screen.getByRole('heading', { name: 'Nhận diện cảm xúc' })).toBeTruthy()
  })
  it('filters by status', () => {
    mount(<ProgramCatalog programs={programs} base="/client/sessions" />)
    HTMLElement.prototype.scrollIntoView = vi.fn()
    fireEvent.click(screen.getByRole('combobox', { name: 'Trạng thái chương trình' }))
    fireEvent.click(screen.getByRole('option', { name: 'Đã hoàn thành' }))
    expect(screen.queryByRole('heading', { name: 'Chăm sóc lo âu' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Nhận diện cảm xúc' })).toBeTruthy()
  })
  it('shows the nearest future appointment and completed sessions', () => {
    mount(<ProgramOverview programs={programs} />)
    expect(screen.getByText('Chăm sóc lo âu · Buổi 2')).toBeTruthy()
    expect(screen.getByText('Buổi đã hoàn thành')).toBeTruthy()
  })
  it('defaults to upcoming appointments on every fresh visit and links to the exact session', () => {
    const firstVisit = mount(<AppointmentCatalog programs={programs} base="/client/sessions" />)
    expect(screen.queryByText('Chăm sóc lo âu · Buổi 1')).toBeNull()
    firstVisit.unmount()
    mount(<AppointmentCatalog programs={programs} base="/client/sessions" />)
    expect(screen.queryByText('Chăm sóc lo âu · Buổi 1')).toBeNull()
    expect(screen.getByRole('button', { name: 'Khoảng thời gian' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Buổi 2/ })).toBeNull()
    allDates()
    expect(screen.getByRole('link', { name: /Buổi 2/ }).getAttribute('href')).toContain(
      'appointmentId=next',
    )
    fireEvent.change(screen.getByRole('textbox', { name: 'Tìm lịch hẹn' }), {
      target: { value: 'missing' },
    })
    expect(screen.getByText('Không có lịch hẹn phù hợp.')).toBeTruthy()
  })
  it('shows past appointments when a legacy notification opens the history', () => {
    render(
      <MemoryRouter initialEntries={['/client/sessions?appointments=all&notification=legacy']}>
        <AppointmentCatalog programs={programs} base="/client/sessions" />
      </MemoryRouter>,
    )
    allDates()
    expect(screen.getByText('Chăm sóc lo âu · Buổi 1')).toBeTruthy()
    expect(screen.getByText(/Thông báo cũ chưa lưu lịch hẹn cụ thể/)).toBeTruthy()
  })
  it('opens appointment details and filters by date', () => {
    mount(<AppointmentCatalog programs={programs} base="/client/sessions" />)
    allDates()
    fireEvent.click(
      screen.getByRole('button', { name: 'Xem chi tiết lịch hẹn Chăm sóc lo âu · Buổi 2' }),
    )
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByText('Thời lượng: 50 phút')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }))
    fireEvent.click(screen.getByRole('button', { name: 'Khoảng thời gian' }))
    expect(screen.getByRole('grid')).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: 'Xem chi tiết lịch hẹn Chăm sóc lo âu · Buổi 1' }),
    ).toBeNull()
  })
  it('shows empty overview and catalog with no enrollment', () => {
    mount(
      <>
        <ProgramOverview programs={[]} />
        <ProgramCatalog programs={[]} base="/client/sessions" />
      </>,
    )
    expect(screen.getByText('Chưa có lịch hẹn sắp tới')).toBeTruthy()
    expect(screen.getByText('Chưa có chương trình điều trị được giao.')).toBeTruthy()
  })
  it('filters ended and cancelled appointments separately', () => {
    const withCancelled = [
      {
        ...programs[0],
        appointments: [
          ...programs[0].appointments,
          {
            id: 'cancelled',
            status: 'cancelled',
            scheduledAt: '2099-02-01',
            durationMin: 50,
            sessionNumber: 3,
          },
        ],
      },
    ]
    mount(<AppointmentCatalog programs={withCancelled} base="/client/sessions" />)
    allDates()
    HTMLElement.prototype.scrollIntoView = vi.fn()
    fireEvent.click(screen.getByRole('combobox', { name: 'Trạng thái lịch hẹn' }))
    fireEvent.click(screen.getByRole('option', { name: 'Đã kết thúc' }))
    expect(screen.getByText('Chăm sóc lo âu · Buổi 1')).toBeTruthy()
    expect(screen.queryByText('Chăm sóc lo âu · Buổi 2')).toBeNull()
    fireEvent.click(screen.getByRole('combobox', { name: 'Trạng thái lịch hẹn' }))
    fireEvent.click(screen.getByRole('option', { name: 'Đã hủy' }))
    expect(screen.getByText('Chăm sóc lo âu · Buổi 3')).toBeTruthy()
    expect(screen.queryByText('Chăm sóc lo âu · Buổi 1')).toBeNull()
  })
  it('retains reason and cancellation time', () => {
    mount(
      <CancellationInfo
        enrollment={{
          cancelledAt: '2026-11-27T01:00:00Z',
          cancellationReason: 'Cần nghỉ',
          cancelledByName: 'Bông',
          cancelledByUniqueCode: '@bong-7x3k',
          cancelledBy: '019b76da-a800-7ed3-bcb9-119b1e418a3f',
        }}
      />,
    )
    expect(screen.getByText('Lý do: Cần nghỉ')).toBeTruthy()
    expect(screen.getByText('Người hủy: Bông · @bong-7x3k')).toBeTruthy()
    expect(screen.queryByText(/019b76da-a800-7ed3-bcb9-119b1e418a3f/)).toBeNull()
  })
})
