import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientIntakePage } from './ClientIntakePage'

import { notify } from '@/components/ui/notify'

const mocks = vi.hoisted(() => ({
  myIntake: { data: { intake: null }, isLoading: false, isError: false },
  submit: vi.fn(),
  navigate: vi.fn(),
}))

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

vi.mock('@/features/intake/data/useIntake', () => ({
  useSubmitIntake: () => ({
    mutateAsync: mocks.submit,
    isPending: false,
    isSuccess: mocks.submit.mock.calls.length > 0,
    reset: vi.fn(),
  }),
  useMyIntake: () => mocks.myIntake,
}))

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useNavigate: () => mocks.navigate,
  }
})

const FORMULATION = {
  presentingProblems: ['Mất ngủ kéo dài ba tháng'],
  predisposingFactors: ['Hay suy nghĩ tiêu cực về công việc'],
  precipitatingFactors: ['Dự án mới gây áp lực'],
  perpetuatingFactors: ['Thức khuya để né'],
  protectiveFactors: ['Bạn thân vẫn nghe lời'],
  cbtHypothesis: 'Có thể giảm mất ngủ bằng CBT-I',
  riskAssessment: {
    level: 'low',
    rationale: 'Không phát hiện dấu hiệu nguy hiểm tức thì.',
    immediateDanger: false,
  },
  suggestedSpecialties: ['Mất ngủ', 'Lo âu'],
  suggestedPopulations: ['Người lớn'],
  severity: 'mild',
  missingInformation: ['Chưa rõ thời gian kéo dài chính xác'],
}

const NARRATIVE = 'Mình mất ngủ ba tháng liền và lo lắng về công việc.'

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/client/intake']}>
      <Routes>
        <Route path="/client/intake" element={<ClientIntakePage />} />
        <Route path="/client/counselors" element={<p>Danh sách tham vấn viên</p>} />
      </Routes>
    </MemoryRouter>,
  )

const originalScrollIntoView = Element.prototype.scrollIntoView
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
})
afterAll(() => {
  if (originalScrollIntoView) Element.prototype.scrollIntoView = originalScrollIntoView
  else delete Element.prototype.scrollIntoView
})

function selectAnswer(name, option) {
  fireEvent.keyDown(screen.getByRole('combobox', { name }), { key: 'ArrowDown' })
  fireEvent.click(screen.getByRole('option', { name: option }))
}

/** Đi qua bước consent → bước story (đã trả lời an toàn + tuổi). */
function fillStory(safetyAnswer = 'no') {
  fireEvent.click(screen.getByRole('checkbox', { name: /đồng ý/i }))
  fireEvent.click(screen.getByRole('button', { name: /Bắt đầu/ }))
  fireEvent.change(screen.getByLabelText(/Mô tả tự do/i), { target: { value: NARRATIVE } })
  selectAnswer('Nhóm tuổi', /Người lớn/)
  const safetyOption = {
    no: /^Không —/,
    yes: /^Có —/,
    unsure: /^Không chắc —/,
  }[safetyAnswer]
  selectAnswer('An toàn tức thì', safetyOption)
  fireEvent.click(screen.getByRole('button', { name: /^Tiếp tục$/ }))
}

/** Đi qua bước goals → bước suitability, rồi bấm nút hoàn thành. */
function fillGoalsAndSubmit() {
  fireEvent.change(screen.getByLabelText(/Mục tiêu chính/i), {
    target: { value: 'Mình muốn ngủ ngon hơn' },
  })
  fireEvent.click(screen.getByRole('button', { name: /^Tiếp tục$/ }))
  selectAnswer('Bạn có thực sự muốn thay đổi tình trạng hiện tại?', /Khá quyết tâm/)
  selectAnswer('Bạn có thể dành bao nhiêu thời gian mỗi tuần?', /Hằng tuần/)
  fireEvent.click(screen.getByRole('button', { name: /Hoàn thành/i }))
}

beforeEach(() => {
  mocks.myIntake = { data: { intake: null }, isLoading: false, isError: false }
  mocks.submit.mockReset()
  mocks.navigate.mockReset()
  notify.error.mockReset()
  notify.success.mockReset()
  mocks.submit.mockResolvedValue({ intake: { id: 'i1', formulation: FORMULATION } })
})

describe('ClientIntakePage — saved assessment', () => {
  it('opens the saved formulation on a fresh visit and permits a new assessment', () => {
    mocks.myIntake = {
      data: { intake: { completedAt: '2026-12-08T15:00:00Z', formulation: FORMULATION } },
      isLoading: false,
      isError: false,
    }
    renderPage()
    expect(screen.getByText('Mất ngủ kéo dài ba tháng')).toBeInTheDocument()
    expect(mocks.submit).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Làm lại đánh giá' }))
    expect(screen.getByRole('heading', { name: /Trước khi bắt đầu/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Xem lại kết quả đã lưu' }))
    expect(screen.getByText('Mất ngủ kéo dài ba tháng')).toBeInTheDocument()
  })

  it('keeps emergency support visible while redoing a saved urgent assessment', () => {
    mocks.myIntake = {
      data: {
        intake: {
          completedAt: '2026-12-08T15:00:00Z',
          safetyAnswer: 'yes',
          formulation: FORMULATION,
        },
      },
      isLoading: false,
      isError: false,
    }
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Làm lại đánh giá' }))
    expect(screen.getByRole('alert')).toHaveTextContent('115')
  })

  it('waits for the saved result before showing the wizard', () => {
    mocks.myIntake = { isLoading: true, isError: false }
    renderPage()
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải kết quả đánh giá')
    expect(screen.queryByRole('button', { name: /Bắt đầu/ })).not.toBeInTheDocument()
  })

  it('offers retry when reading the saved result fails', () => {
    const refetch = vi.fn()
    mocks.myIntake = { isLoading: false, isError: true, refetch }
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})

describe('ClientIntakePage — wizard 5P', () => {
  it('bắt đầu ở bước đồng ý và không hỏi PHQ-9', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: /Trước khi bắt đầu/ })).toBeInTheDocument()
    expect(screen.queryByText(/PHQ-9/)).not.toBeInTheDocument()
    expect(screen.queryByText(/bảng hỏi PHQ/)).not.toBeInTheDocument()
  })

  it('nút tiếp tục bị khoá cho tới khi có đồng ý', () => {
    renderPage()
    expect(screen.getByRole('button', { name: /Bắt đầu/ })).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox', { name: /đồng ý/i }))
    expect(screen.getByRole('button', { name: /Bắt đầu/ })).toBeEnabled()
  })

  it('bước 2 hỏi câu chuyện, câu hỏi an toàn và nhóm tuổi', () => {
    renderPage()
    fireEvent.click(screen.getByRole('checkbox', { name: /đồng ý/i }))
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu/ }))

    expect(screen.getByLabelText(/Mô tả tự do/i)).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: /an toàn/i })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: /tuổi/i })).toBeInTheDocument()
  })

  it('không cho đi tiếp khi narrative dưới 30 ký tự', () => {
    renderPage()
    fireEvent.click(screen.getByRole('checkbox', { name: /đồng ý/i }))
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu/ }))

    fireEvent.change(screen.getByLabelText(/Mô tả tự do/i), { target: { value: 'quá ngắn' } })
    selectAnswer('Nhóm tuổi', /Người lớn/)
    selectAnswer('An toàn tức thì', /^Không —/)

    expect(screen.getByRole('button', { name: /Tiếp tục|Hoàn thành phần này/ })).toBeDisabled()
  })

  it('nộp payload 5P và hiện bản nháp 5P sau khi submit thành công', async () => {
    renderPage()
    fillStory()
    fillGoalsAndSubmit()

    await waitFor(() => expect(mocks.submit).toHaveBeenCalled())

    const payload = mocks.submit.mock.calls[0][0]
    expect(payload).toMatchObject({
      consent: true,
      safetyAnswer: 'no',
      ageGroup: 'adult',
    })
    expect(payload.intakeText).toContain('Mình mất ngủ')
    expect(payload).not.toHaveProperty('answers')
    expect(payload).not.toHaveProperty('phq9Score')

    // Bản nháp 5P hiện ra, KHÔNG tự nhảy sang /client/counselors.
    expect(await screen.findByText(/Mất ngủ kéo dài ba tháng/)).toBeInTheDocument()
    expect(mocks.navigate).not.toHaveBeenCalled()
  })

  it('bản nháp 5P ghi rõ là bản nháp AI cần chuyên gia xem lại', async () => {
    renderPage()
    fillStory()
    fillGoalsAndSubmit()

    expect(await screen.findByText(/bản nháp AI, không phải chẩn đoán/i)).toBeInTheDocument()
    expect(screen.getByText(/chuyên gia được cấp phép sẽ xem lại/i)).toBeInTheDocument()
  })

  it('bấm hoàn thành hai lần chỉ gửi MỘT request (chặn double-submit)', async () => {
    renderPage()
    fillStory()
    fillGoalsAndSubmit()

    const finish = screen.getByRole('button', { name: /Hoàn thành/i })
    fireEvent.click(finish)
    fireEvent.click(finish)

    await screen.findByText(/Mất ngủ kéo dài ba tháng/)
    expect(mocks.submit).toHaveBeenCalledTimes(1)
  })

  it('nút tới trang tham vấn viên chỉ đi sau khi người dùng bấm', async () => {
    renderPage()
    fillStory()
    fillGoalsAndSubmit()

    const gotoCounselors = await screen.findByRole('button', {
      name: /tham vấn viên được đề xuất/i,
    })
    expect(mocks.navigate).not.toHaveBeenCalled()
    fireEvent.click(gotoCounselors)
    // KHÔNG truyền narrative/formulation qua router state — server đã lưu.
    expect(mocks.navigate).toHaveBeenCalledWith('/client/counselors')
  })

  it('server không trả formulation thì vẫn cho đi tiếp, không mắc kẹt', async () => {
    mocks.submit.mockResolvedValue({ intake: { id: 'i1' } })

    renderPage()
    fillStory()
    fillGoalsAndSubmit()

    expect(await screen.findByText(/AI chưa tạo được bản nháp/i)).toBeInTheDocument()
    const gotoCounselors = screen.getByRole('button', { name: /tham vấn viên được đề xuất/i })
    fireEvent.click(gotoCounselors)
    expect(mocks.navigate).toHaveBeenCalledWith('/client/counselors')
  })

  it('chuyển focus sang màn hình bản nháp sau khi submit', async () => {
    renderPage()
    fillStory()
    fillGoalsAndSubmit()

    await screen.findByText(/Mất ngủ kéo dài ba tháng/)

    // Sau khi wizard biến mất, focus phải nằm trong màn hình mới — không
    // phải rơi về <body> (người dùng bàn phím sẽ phải Tab lại từ đầu).
    await waitFor(() => {
      const active = document.activeElement
      expect(active).not.toBe(document.body)
      expect(active?.closest('[data-testid="intake-draft"]')).toBeTruthy()
    })
  })

  it('nộp lỗi thì giữ nguyên wizard, không mất dữ liệu đã điền', async () => {
    mocks.submit.mockRejectedValue(new Error('Mạng lỗi'))

    renderPage()
    fillStory()
    fillGoalsAndSubmit()

    await waitFor(() => expect(mocks.submit).toHaveBeenCalled())
    // Vẫn ở bước suitability (nút "Quay lại" còn hiện), không nhảy sang
    // màn hình bản nháp.
    expect(screen.getByRole('button', { name: /Quay lại/ })).toBeInTheDocument()
    expect(screen.queryByText(/Bản nháp 5P của bạn/)).not.toBeInTheDocument()
    // Người dùng phải được báo lỗi, không im lặng nuốt mất.
    await waitFor(() =>
      expect(notify.error).toHaveBeenCalledWith(expect.stringContaining('Mạng lỗi')),
    )
  })
})

describe('ClientIntakePage — an toàn và nguy cơ', () => {
  it('hiện cảnh báo khẩn cấp khi người dùng trả lời có nguy hiểm tức thì', async () => {
    renderPage()
    fillStory('yes')
    fillGoalsAndSubmit()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/115/)
    expect(alert).toHaveTextContent(/khẩn cấp/i)
    // Không chặn chăm sóc: bản nháp vẫn hiện và vẫn có nút đi tiếp.
    expect(screen.getByText(/Mất ngủ kéo dài ba tháng/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tham vấn viên được đề xuất/i })).toBeInTheDocument()
  })

  it('hiện cảnh báo khẩn cấp khi server trả immediateDanger', async () => {
    mocks.submit.mockResolvedValue({
      intake: {
        id: 'i1',
        formulation: {
          ...FORMULATION,
          riskAssessment: {
            level: 'high',
            rationale: 'Có dấu hiệu nguy hiểm tức thì.',
            immediateDanger: true,
          },
        },
      },
    })

    renderPage()
    fillStory()
    fillGoalsAndSubmit()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/115/)
  })

  it('không hiện cảnh báo khẩn cấp khi rủi ro thấp', async () => {
    renderPage()
    fillStory()
    fillGoalsAndSubmit()

    await screen.findByText(/Mất ngủ kéo dài ba tháng/)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('hiển thị mức rủi ro bằng tiếng Việt, không lộ token kỹ thuật', async () => {
    renderPage()
    fillStory()
    fillGoalsAndSubmit()

    await screen.findByText(/Mất ngủ kéo dài ba tháng/)
    expect(screen.getByText('Thấp')).toBeInTheDocument()
    expect(screen.queryByText(/^low$/)).not.toBeInTheDocument()
  })
})
