import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CourseIntroduction } from './CourseIntroduction'

describe('CourseIntroduction', () => {
  it('hiển thị dữ liệu trống và mô-đun chỉ đọc', () => {
    render(
      <CourseIntroduction
        curriculum={{ title: 'CBT' }}
        sessions={[{ number: 1, title: 'Bắt đầu' }]}
      />,
    )
    expect(
      screen.getByText('Người phụ trách chưa bổ sung phần giới thiệu chương trình.'),
    ).toBeTruthy()
    expect(screen.getByText('Chưa có thời lượng')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Kết quả', exact: true }))
    expect(screen.getByText('Người phụ trách chưa bổ sung kết quả mong đợi.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Mô-đun', exact: true }))
    expect(screen.getByText('Buổi 1 · Bắt đầu')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Buổi 1/ })).toBeNull()
  })
  it('hiển thị dữ liệu JSON cũ, kết quả và điều hướng mô-đun', () => {
    const select = vi.fn()
    render(
      <CourseIntroduction
        curriculum={{
          title: 'CBT',
          level: 'Cơ bản',
          durationLabel: '8 tuần',
          outcomes: '["Nhận diện suy nghĩ"]',
          targetSpecialty: '["Lo âu"]',
        }}
        sessions={[{ number: 1, title: 'Bắt đầu' }]}
        onSelect={select}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Kết quả', exact: true }))
    expect(screen.getByText('Nhận diện suy nghĩ')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Khuyến nghị', exact: true }))
    expect(screen.getByText(/Chuyên môn mục tiêu: Lo âu/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Mô-đun', exact: true }))
    fireEvent.click(screen.getByRole('button', { name: /Buổi 1 · Bắt đầu/ }))
    expect(select).toHaveBeenCalledWith(1)
    fireEvent.click(screen.getByRole('button', { name: 'Lời chứng thực', exact: true }))
    expect(screen.getByText(/Chưa có lời chứng thực/)).toBeTruthy()
  })
})
