import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { CourseIntroduction } from './CourseIntroduction'

describe('CourseIntroduction', () => {
  it('renders all sections together with scroll links and expandable modules', () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    render(
      <CourseIntroduction
        curriculum={{
          title: 'CBT',
          summary: 'Giới thiệu CBT',
          outcomes: '["Nhận diện suy nghĩ"]',
          targetSpecialty: '["Lo âu"]',
          recommendations: 'Mang sổ ghi chép',
          testimonials: 'Phản hồi được cho phép',
          facilitatorName: 'Nguyễn An',
          facilitatorBio: 'Tham vấn CBT',
          scheduleNote: 'Mỗi tuần một buổi',
        }}
        sessions={[
          { number: 1, title: 'Bắt đầu', objectives: ['Mục tiêu buổi'], agenda: ['Thảo luận'] },
        ]}
      />,
    )
    for (const text of [
      'Giới thiệu CBT',
      'Nhận diện suy nghĩ',
      'Mang sổ ghi chép',
      'Phản hồi được cho phép',
      'Nguyễn An',
      'Mỗi tuần một buổi',
    ])
      expect(screen.getByText(text)).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Kết quả', exact: true })
    expect(document.getElementById(link.getAttribute('href').slice(1))).toBeTruthy()
    fireEvent.click(link)
    expect(scroll).toHaveBeenCalled()
    fireEvent.click(screen.getByText('Bắt đầu'))
    expect(screen.getByText('Mục tiêu buổi', { selector: 'li' })).toBeVisible()
    expect(screen.getByText('Thảo luận')).toBeVisible()
  })
  it('renders empty content without inventing testimonials', () => {
    render(<CourseIntroduction curriculum={{ title: 'CBT' }} />)
    expect(screen.getByText('Chưa có thời lượng')).toBeTruthy()
    expect(
      screen.getByText('Chưa có lời chứng thực được công bố cho chương trình này.'),
    ).toBeTruthy()
    expect(screen.getByText('Chưa bổ sung thông tin người phụ trách')).toBeTruthy()
  })
})
