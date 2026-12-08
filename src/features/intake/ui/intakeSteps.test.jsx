import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { ConsentStep } from './ConsentStep'
import { GoalsStep } from './GoalsStep'
import { StoryStep } from './StoryStep'
import { SuitabilityStep } from './SuitabilityStep'

const originalScrollIntoView = Element.prototype.scrollIntoView
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
})
afterAll(() => {
  if (originalScrollIntoView) Element.prototype.scrollIntoView = originalScrollIntoView
  else delete Element.prototype.scrollIntoView
})

describe('SuitabilityStep — select answers', () => {
  it('marks motivation and time as required while social support stays optional', () => {
    render(
      <SuitabilityStep
        suitability={{ motivation: 0, timeCommitment: '', socialSupport: 0 }}
        onChange={() => {}}
      />,
    )
    for (const name of [
      'Bạn có thực sự muốn thay đổi tình trạng hiện tại?',
      'Bạn có thể dành bao nhiêu thời gian mỗi tuần?',
    ]) {
      expect(screen.getByRole('combobox', { name })).toHaveAttribute('aria-required', 'true')
      expect(
        screen.getByRole('heading', { name }).querySelector('.text-rose-600'),
      ).toHaveTextContent('*')
    }
    const optional = 'Gia đình hoặc bạn bè có hỗ trợ bạn lúc này không?'
    expect(screen.getByRole('combobox', { name: optional })).toHaveAttribute(
      'aria-required',
      'false',
    )
    expect(
      screen.getByRole('heading', { name: optional }).querySelector('.text-rose-600'),
    ).toBeNull()
  })
  it('keeps numeric zero answers selected and forwards numeric values', async () => {
    const onChange = vi.fn()
    render(
      <SuitabilityStep
        suitability={{ motivation: 0, timeCommitment: 'weekly', socialSupport: 0 }}
        onChange={onChange}
      />,
    )
    expect(screen.getAllByRole('combobox')).toHaveLength(3)
    const motivation = screen.getByRole('combobox', {
      name: 'Bạn có thực sự muốn thay đổi tình trạng hiện tại?',
    })
    expect(motivation).toHaveTextContent('Đang phân vân')
    expect(
      screen.getByRole('combobox', { name: 'Gia đình hoặc bạn bè có hỗ trợ bạn lúc này không?' }),
    ).toHaveTextContent('Một mình')
    fireEvent.keyDown(motivation, { key: 'ArrowDown' })
    fireEvent.click(await screen.findByRole('option', { name: /Rất cao/ }))
    expect(onChange).toHaveBeenCalledWith({
      motivation: 100,
      timeCommitment: 'weekly',
      socialSupport: 0,
    })
  })
})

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

describe('GoalsStep — multiple quick goals', () => {
  it('selects multiple goals and removes a chip while preserving the broad goal', () => {
    const changed = vi.fn()
    function Harness() {
      const [goals, setGoals] = useState({
        broadGoal: 'Mình muốn ngủ tốt hơn',
        operationalGoals: [],
      })
      return (
        <GoalsStep
          goals={goals}
          onChange={(next) => {
            setGoals(next)
            changed(next)
          }}
        />
      )
    }
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Hoặc chọn nhanh' }))
    const anxiety = screen.getByRole('checkbox', { name: /Giảm lo lắng hằng ngày/ })
    fireEvent.click(anxiety)
    fireEvent.click(screen.getByRole('checkbox', { name: /Cải thiện giấc ngủ/ }))
    expect(changed).toHaveBeenLastCalledWith({
      broadGoal: 'Mình muốn ngủ tốt hơn',
      operationalGoals: ['Giảm lo lắng hằng ngày', 'Cải thiện giấc ngủ'],
    })
    expect(anxiety).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ chọn Giảm lo lắng hằng ngày' }))
    expect(changed).toHaveBeenLastCalledWith({
      broadGoal: 'Mình muốn ngủ tốt hơn',
      operationalGoals: ['Cải thiện giấc ngủ'],
    })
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

  it('uses five named select boxes and allows vertical textarea resizing', () => {
    renderStory()
    for (const label of [
      'An toàn tức thì',
      'Nhóm tuổi',
      'Giấc ngủ',
      'Vận động thể chất',
      'Hỗ trợ xã hội',
    ]) {
      expect(screen.getByRole('combobox', { name: label })).toBeInTheDocument()
    }
    expect(screen.getByLabelText(/Mô tả tự do/i)).toHaveClass('resize-y')
    expect(screen.getByLabelText(/Mô tả tự do/i)).toHaveAttribute('aria-required', 'true')
    for (const label of ['An toàn tức thì', 'Nhóm tuổi']) {
      expect(screen.getByRole('combobox', { name: label })).toHaveAttribute('aria-required', 'true')
    }
    for (const label of ['Giấc ngủ', 'Vận động thể chất', 'Hỗ trợ xã hội']) {
      expect(screen.getByRole('combobox', { name: label })).toHaveAttribute(
        'aria-required',
        'false',
      )
    }
    for (const title of [/Ngay lúc này, bạn có đang/, /Bạn thuộc nhóm tuổi nào/]) {
      expect(
        screen.getByRole('heading', { name: title }).querySelector('.text-rose-600'),
      ).toHaveTextContent('*')
    }
  })

  it('keeps all three safety answers explicit and forwards the selected value', async () => {
    const onSafetyAnswerChange = vi.fn()
    renderStory({ onSafetyAnswerChange })
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'An toàn tức thì' }), {
      key: 'ArrowDown',
    })
    expect(await screen.findAllByRole('option')).toHaveLength(3)
    fireEvent.click(screen.getByRole('option', { name: /Có.*Mình đang nghĩ/ }))
    expect(onSafetyAnswerChange).toHaveBeenCalledWith('yes')
  })

  it('preserves other lifestyle answers and allows clearing an optional answer', async () => {
    const onLifestyleChange = vi.fn()
    renderStory({
      lifestyle: { sleep: 'good', exercise: 'regular', socialSupport: 'strong' },
      onLifestyleChange,
    })
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Giấc ngủ' }), { key: 'ArrowDown' })
    fireEvent.click(await screen.findByRole('option', { name: 'Không trả lời' }))
    expect(onLifestyleChange).toHaveBeenCalledWith({
      sleep: '',
      exercise: 'regular',
      socialSupport: 'strong',
    })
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
