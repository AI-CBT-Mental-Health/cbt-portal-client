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
          techniques: '["Giáo dục tâm lý","Hoạt hóa hành vi"]',
          recommendations: 'Mang sổ ghi chép',
          testimonials: 'Phản hồi được cho phép',
          facilitatorName: 'Nguyễn An',
          facilitatorBio: 'Tham vấn CBT',
          scheduleNote: 'Mỗi tuần một buổi',
          shortTitle: 'CBT-TC',
          format: 'Trực tiếp kết hợp tự thực hành',
          populationSuitability: '["Người trưởng thành"]',
          source: 'Tài liệu tham khảo CBT 2026',
          sessionDurationMin: 45,
          minSeverity: 'mild',
          maxSeverity: 'moderate',
        }}
        sessions={[
          {
            number: 1,
            title: 'Bắt đầu',
            objectives: ['Mục tiêu buổi'],
            agenda: ['Thảo luận'],
            lessonPlan: '<p>Nội dung giáo án chi tiết</p>',
            materials: [
              {
                id: 'm1',
                name: 'Phiếu thực hành',
                url: 'https://example.com/practice.pdf',
                instructions: 'Điền trước buổi gặp',
              },
            ],
          },
        ]}
      />,
    )
    for (const text of [
      'Giới thiệu CBT',
      'Giáo dục tâm lý',
      'Hoạt hóa hành vi',
      'Nhận diện suy nghĩ',
      'Mang sổ ghi chép',
      'Nguyễn An',
      'CBT-TC',
      'Trực tiếp kết hợp tự thực hành',
      'Người trưởng thành',
      'Tài liệu tham khảo CBT 2026',
      '45 phút',
      'Nhẹ đến Trung bình',
    ])
      expect(screen.getByText(text)).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Kết quả', exact: true })
    expect(document.getElementById(link.getAttribute('href').slice(1))).toBeTruthy()
    fireEvent.click(link)
    expect(scroll).toHaveBeenCalled()
    fireEvent.click(screen.getByText('Bắt đầu'))
    expect(screen.getByText('Mục tiêu buổi', { selector: 'li' })).toBeVisible()
    expect(screen.getByText('Thảo luận')).toBeVisible()
    expect(screen.getAllByText('Mỗi tuần một buổi')).toHaveLength(2)
    expect(screen.getByText('Nội dung giáo án chi tiết')).toBeVisible()
    expect(screen.getByText('Điền trước buổi gặp')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Phiếu thực hành' })).toHaveAttribute(
      'href',
      'https://example.com/practice.pdf',
    )
  })
  it('renders empty content without inventing testimonials', () => {
    render(<CourseIntroduction curriculum={{ title: 'CBT' }} />)
    expect(screen.getByText('Chưa có thời lượng')).toBeTruthy()
    expect(
      screen.getByText('Đánh giá do thân chủ hoàn thành 100% chương trình gửi về người phụ trách.'),
    ).toBeTruthy()
    expect(screen.getByText('Chưa bổ sung thông tin người phụ trách')).toBeTruthy()
  })
})
