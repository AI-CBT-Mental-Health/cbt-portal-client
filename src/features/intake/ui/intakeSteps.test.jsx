import { fireEvent, render, screen } from '@testing-library/react'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { ConsentStep } from './ConsentStep'
import { StoryStep } from './StoryStep'

// Radix Select gọi `scrollIntoView` trên item được focus — jsdom không có.
const originalScrollIntoView = Element.prototype.scrollIntoView
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
})
afterAll(() => {
  if (originalScrollIntoView) Element.prototype.scrollIntoView = originalScrollIntoView
  else delete Element.prototype.scrollIntoView
})

describe('ConsentStep — cam kết đúng thực tế', () => {
  const renderConsent = (props = {}) =>
    render(<ConsentStep consent={false} onConsentChange={() => {}} {...props} />)

  it('không hứa tuân thủ HIPAA', () => {
    renderConsent()
    expect(screen.queryByText(/HIPAA/)).not.toBeInTheDocument()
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

  it('báo thay đổi khi người dùng đồng ý', () => {
    const onConsentChange = vi.fn()
    renderConsent({ onConsentChange })
    fireEvent.click(screen.getByRole('checkbox', { name: /đồng ý/i }))
    expect(onConsentChange).toHaveBeenCalledWith(true)
  })
})

describe('StoryStep — câu chuyện và an toàn', () => {
  const renderStory = (props = {}) =>
    render(
      <StoryStep
        intakeText=""
        onIntakeTextChange={() => {}}
        safetyAnswer=""
        onSafetyAnswerChange={() => {}}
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

  it('hiển thị gợi ý kể chuyện thay vì bảng hỏi', () => {
    renderStory()
    expect(screen.getByRole('region', { name: 'Gợi ý kể chuyện' })).toBeInTheDocument()
    expect(screen.getByText('Điều gì đang khiến bạn nặng lòng nhất lúc này?')).toBeInTheDocument()
  })

  it('textarea bắt buộc, cho phép kéo giãn dọc và liên kết nhãn', () => {
    renderStory()
    const textarea = screen.getByLabelText(/Mô tả tự do/i)
    expect(textarea).toHaveClass('resize-y')
    expect(textarea).toHaveAttribute('aria-required', 'true')
  })

  it('giới hạn độ dài câu chuyện ở 4000 ký tự và báo rõ mốc', () => {
    renderStory()
    expect(screen.getByLabelText(/Mô tả tự do/i)).toHaveAttribute('maxLength', '4000')
    expect(screen.getByText(/\/4000 ký tự/)).toBeInTheDocument()
  })

  it('câu hỏi an toàn là bắt buộc', () => {
    renderStory()
    expect(screen.getByRole('combobox', { name: 'An toàn tức thì' })).toHaveAttribute(
      'aria-required',
      'true',
    )
  })

  it('giữ đủ ba lựa chọn an toàn và chuyển giá trị đã chọn', async () => {
    const onSafetyAnswerChange = vi.fn()
    renderStory({ onSafetyAnswerChange })
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'An toàn tức thì' }), {
      key: 'ArrowDown',
    })
    expect(await screen.findAllByRole('option')).toHaveLength(3)
    fireEvent.click(screen.getByRole('option', { name: /Có.*Mình đang nghĩ/ }))
    expect(onSafetyAnswerChange).toHaveBeenCalledWith('yes')
  })
})
