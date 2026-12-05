import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ConsentStep } from './ConsentStep'
import { StoryStep } from './StoryStep'

describe('ConsentStep — cam kết đúng thực tế', () => {
  const renderConsent = (props = {}) =>
    render(<ConsentStep consent={false} onConsentChange={() => {}} onBegin={() => {}} {...props} />)

  it('không hứa tuân thủ HIPAA', () => {
    renderConsent()
    expect(screen.queryByText(/HIPAA/)).not.toBeInTheDocument()
    expect(screen.queryByText(/chuẩn HIPAA/)).not.toBeInTheDocument()
  })

  it('không hứa không có bên thứ ba nào', () => {
    renderConsent()
    expect(screen.queryByText(/không bên thứ ba/i)).not.toBeInTheDocument()
  })

  it('nói rõ câu chuyện được gửi tới nhà cung cấp AI để tạo bản nháp', () => {
    renderConsent()
    expect(screen.getByText(/nhà cung cấp AI/i)).toBeInTheDocument()
  })

  it('nói rõ bản nháp được chuyên gia có thẩm quyền xem lại', () => {
    renderConsent()
    expect(screen.getByText(/chuyên gia có thẩm quyền/i)).toBeInTheDocument()
  })

  it('không hứa chỉ tham vấn viên đọc', () => {
    renderConsent()
    expect(
      screen.queryByText(/Chỉ bạn và tham vấn viên được chọn đọc được/),
    ).not.toBeInTheDocument()
  })

  it('vẫn giữ cảnh báo gọi 115', () => {
    renderConsent()
    expect(screen.getByRole('link', { name: '115' })).toHaveAttribute('href', 'tel:115')
  })
})

describe('StoryStep — câu chuyện, an toàn, tuổi', () => {
  const renderStory = (props = {}) =>
    render(
      <StoryStep
        intakeText=""
        lifestyle={{ sleep: '', exercise: '', socialSupport: '' }}
        onIntakeTextChange={() => {}}
        onLifestyleChange={() => {}}
        safetyAnswer=""
        ageGroup=""
        onSafetyAnswerChange={() => {}}
        onAgeGroupChange={() => {}}
        {...props}
      />,
    )

  it('không hứa chỉ tham vấn viên đọc câu chuyện', () => {
    renderStory()
    expect(screen.queryByText(/Chỉ tham vấn viên bạn chọn mới đọc được/)).not.toBeInTheDocument()
  })

  it('nói rõ câu chuyện được gửi tới nhà cung cấp AI', () => {
    renderStory()
    expect(screen.getByText(/nhà cung cấp AI/i)).toBeInTheDocument()
  })

  it('hỏi câu hỏi nguy hiểm tức thì với ba lựa chọn', () => {
    renderStory()
    expect(screen.getByRole('list', { name: /an toàn/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^KhôngMình không nghĩ/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^CóMình đang nghĩ/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Không chắcMình không chắc/ })).toBeInTheDocument()
  })

  it('hỏi nhóm tuổi với ba lựa chọn', () => {
    renderStory()
    expect(screen.getByRole('list', { name: /tuổi/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /vị thành niên/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Người lớn/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /cao tuổi/i })).toBeInTheDocument()
  })

  it('nhãn của textarea có liên kết id để trình đọc màn hình đọc được', () => {
    renderStory()
    expect(screen.getByLabelText(/Mô tả tự do/i)).toBeInTheDocument()
  })

  it('giới hạn độ dài câu chuyện ở 4000 ký tự và báo rõ mốc', () => {
    renderStory()
    const textarea = screen.getByLabelText(/Mô tả tự do/i)
    expect(textarea).toHaveAttribute('maxLength', '4000')
    expect(screen.getByText(/\/4000 ký tự/)).toBeInTheDocument()
  })
})
