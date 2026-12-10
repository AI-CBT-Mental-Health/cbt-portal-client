import { render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { SupervisorQueuePage } from './SupervisorQueuePage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

/**
 * Render thật (jsdom) — dùng khi cần QUERY theo nghĩa, không phải so khớp
 * chuỗi HTML.
 *
 * Vì sao cần: `renderToString` sinh HTML đã serialize, React chen comment
 * node giữa các text node. Regex trên chuỗi đó rất dễ "trượt" — trượt khỏi
 * đúng thứ cần bảo vệ. Query theo DOM thật thì không.
 */
function renderDom(element) {
  return render(<MemoryRouter>{element}</MemoryRouter>)
}

/** Ghi lại tham số từng lần gọi hook để assert cờ `enabled` của tab. */
const queueCalls = []
/** Ghi lại id yêu cầu được hỏi lịch sử gợi ý. */
const recommendationCalls = []

/**
 * Fixture hàng đợi.
 * `pendingRequests` được thay bằng `setPendingRequests` trước khi render.
 */
let pendingRequests = []
/** Lịch sử gợi ý trả cho mọi yêu cầu. */
let recommendationRuns = []

/**
 * Ca có bản nháp 5P (narrative-only).
 *
 * Đây là ca đại diện cho luồng mới: client kể câu chuyện, AI sinh formulation
 * 5P, server KHÔNG ghi điểm PHQ-9.
 */
const NARRATIVE_ONLY_REQUEST = {
  id: 'cr-2',
  clientId: 'c-002',
  clientName: 'Lê Thị B',
  counselorId: 't-1',
  counselorName: 'BS. Nguyễn B',
  status: 'pending',
  origin: 'client',
  createdAt: '2026-10-14T09:00:00Z',
  hasNewerIntake: false,
  intake: {
    ageGroup: 'adult',
    safetyAnswer: 'no',
    broadGoal: 'Giảm mất ngủ và lo âu buổi tối',
    completedAt: '2026-10-13T08:00:00Z',
    formulation: {
      presentingProblems: ['Mất ngủ kéo dài 3 tháng', 'Lo âu buổi tối tăng mạnh'],
      predisposingFactors: ['Từ nhỏ hay khó ngủ'],
      precipitatingFactors: ['Công việc cao đêm kéo dài'],
      perpetuatingFactors: ['Tránh nằm ngủ để không phải đối diện suy nghĩ'],
      protectiveFactors: ['Tập thể dục đều', 'Có bạn bè thân'],
      cbtHypothesis: 'Suy nghĩ về hiệu quả công việc kích hoạt lo âu, lo âu làm nằm trằn trọc.',
      riskAssessment: {
        level: 'moderate',
        rationale: 'Không nhắc tới ý định tự hại, nhưng có mất ngủ kéo dài và suy nghĩ tiêu cực.',
        immediateDanger: false,
      },
      suggestedSpecialties: ['Mất ngủ', 'Lo âu'],
      suggestedPopulations: ['adults'],
      severity: 'moderate',
      missingInformation: ['Tần suất uống cà phê buổi tối', 'Có dùng thuốc ngủ không'],
    },
  },
}

/**
 * Ca có formulation rủi ro CAO và có intake mới hơn bản đóng băng.
 */
const HIGH_RISK_REQUEST = {
  id: 'cr-3',
  clientId: 'c-003',
  clientName: 'Phạm Văn C',
  counselorId: 't-1',
  counselorName: 'BS. Nguyễn B',
  status: 'pending',
  origin: 'client',
  createdAt: '2026-10-15T09:00:00Z',
  hasNewerIntake: true,
  intake: {
    ageGroup: 'adult',
    safetyAnswer: 'yes',
    broadGoal: 'Không rõ',
    completedAt: '2026-10-14T08:00:00Z',
    formulation: {
      presentingProblems: ['Có ý nghĩ tự làm hại bản thân'],
      predisposingFactors: [],
      precipitatingFactors: ['Mất việc đột ngột'],
      perpetuatingFactors: [],
      protectiveFactors: ['Gia đình đang ở cùng'],
      cbtHypothesis: null,
      riskAssessment: {
        level: 'high',
        rationale: 'Câu chuyện có nhắc trực tiếp tới ý nghĩ tự hại.',
        immediateDanger: true,
      },
      suggestedSpecialties: ['Trầm cảm'],
      suggestedPopulations: ['adults'],
      severity: null,
      missingInformation: ['Đã có kế hoạch tự hại chưa', 'Có thuốc trong nhà không'],
    },
  },
}

function setPendingRequests(requests) {
  pendingRequests = requests
}

function setRecommendationRuns(runs) {
  recommendationRuns = runs
}

const RUN_WITH_MATCH = {
  id: 'run-1',
  intakeVersionId: 'iv-7',
  createdAt: '2026-10-14T09:05:00Z',
  status: 'completed',
  choices: [
    {
      counselorId: 't-2',
      rank: 1,
      explanation: 'Chuyên môn khớp nhu cầu mất ngủ.',
      profileSnapshot: { fullName: 'BS. Nguyễn C' },
      eligibility: { current: true, reason: null },
    },
    {
      counselorId: 't-3',
      rank: 2,
      explanation: 'Có kinh nghiệm lo âu nhưng lịch kín.',
      profileSnapshot: { fullName: 'BS. Trần D' },
      eligibility: { current: false, reason: 'không còn phù hợp với đánh giá hiện tại' },
    },
  ],
}

vi.mock('@/features/connection-requests/data/useConnectionRequests', () => ({
  useSupervisorReviewQueue: (options = {}) => {
    queueCalls.push(options)
    const { status } = options
    const requests = status === 'pending' ? pendingRequests : []
    return {
      requests,
      isLoading: false,
      isError: false,
      refetch: () => {},
      fetchNextPage: () => {},
      hasNextPage: false,
      isFetchingNextPage: false,
    }
  },
  useConnectionRequestRecommendations: (id) => {
    recommendationCalls.push(id)
    return { data: { runs: recommendationRuns } }
  },
  useSupervisorApprove: () => ({ mutateAsync: async () => {}, isPending: false }),
  useSupervisorReject: () => ({ mutateAsync: async () => {}, isPending: false }),
  explainReviewError: () => '',
}))

vi.mock('@/features/counselors/data/useCounselors', () => ({
  useCounselors: () => ({
    data: {
      counselors: [
        { id: 't-2', fullName: 'BS. Nguyễn C', specialty: ['Lo âu'] },
        { id: 't-3', fullName: 'BS. Trần D', specialty: ['Trầm cảm'] },
      ],
    },
  }),
}))

/**
 * Hàng đợi là nơi DUY NHẤT supervisor xử lý yêu cầu kết nối.
 *
 * Test này giữ cho trang gộp không quay lại trạng thái cũ:
 *  - Chỉ 2 tab (việc phải làm / tra cứu lịch sử), không có tab thứ ba trùng.
 *  - Tab "Tất cả" không gọi API khi chưa mở (lịch sử dài).
 *  - Hồ sơ intake hiện ngay trên row để quyết định trên cơ sở lâm sàng.
 */
describe('SupervisorQueuePage — hàng đợi gộp', () => {
  it('render 2 tab: Chờ duyệt + Tất cả', () => {
    queueCalls.length = 0
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Chờ duyệt')
    expect(html).toContain('Tất cả')
    expect(html).not.toContain('Đã xử lý (')
  })

  it('tab Tất cả chỉ tải khi được mở', () => {
    queueCalls.length = 0
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    renderWithRouter(<SupervisorQueuePage />)
    const allCall = queueCalls.find((c) => c.status === 'all')
    expect(allCall).toBeTruthy()
    expect(allCall.enabled).toBe(false)
    expect(queueCalls.some((c) => c.status === 'pending')).toBe(true)
  })

  it('hiện hồ sơ intake đóng băng (nhóm tuổi, an toàn, mục tiêu) cho từng yêu cầu', () => {
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Lê Thị B')
    expect(html).toContain('Nhóm tuổi')
    expect(html).toContain('An toàn tức thì')
    expect(html).toContain('Giảm mất ngủ và lo âu buổi tối')
    // Không còn thang đo PHQ-9/GAD-7 trên màn hình duyệt.
    expect(html).not.toContain('PHQ-9')
    expect(html).not.toContain('GAD-7')
  })

  it('có đủ 3 hành động duyệt trên row đang chờ', () => {
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Duyệt')
    expect(html).toContain('Đề xuất bác sĩ khác')
    expect(html).toContain('Từ chối')
  })

  it('không nhắc tới route cũ /review hay /inbox', () => {
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).not.toContain('/supervisor/review')
    expect(html).not.toContain('/supervisor/inbox')
  })

  it('cảnh báo khi bệnh nhân đã nộp đánh giá mới hơn bản đóng băng', () => {
    setPendingRequests([HIGH_RISK_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Bệnh nhân đã nộp đánh giá mới hơn')
  })
})

/**
 * Rà soát 5P — trái tim của màn hình duyệt.
 */
describe('SupervisorQueuePage — rà soát bản nháp 5P', () => {
  it('hiện đủ 5 nhóm yếu tố 5P, giả thuyết CBT, lý do rủi ro và thông tin còn thiếu', () => {
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)

    expect(html).toContain('Vấn đề hiện tại')
    expect(html).toContain('Yếu tố dễ có')
    expect(html).toContain('Yếu tố thúc đẩy')
    expect(html).toContain('Yếu tố duy trì')
    expect(html).toContain('Yếu tố bảo vệ')
    expect(html).toContain('Giả thuyết CBT')
    expect(html).toContain('Suy nghĩ về hiệu quả công việc kích hoạt lo âu')
    expect(html).toContain('Mức rủi ro được ghi nhận')
    expect(html).toContain('Không nhắc tới ý định tự hại')
    expect(html).toContain('Chuyên gia có thể hỏi thêm')
    expect(html).toContain('Tần suất uống cà phê buổi tối')
  })

  it('nói rõ đây là bản nháp AI cần chuyên gia có thẩm quyền xem lại', () => {
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Bản nháp AI, không phải chẩn đoán')
    expect(html).toContain('xem lại')
  })

  it('parse được formulation dạng chuỗi JSON', () => {
    setPendingRequests([
      {
        ...NARRATIVE_ONLY_REQUEST,
        intake: {
          ...NARRATIVE_ONLY_REQUEST.intake,
          formulation: JSON.stringify(NARRATIVE_ONLY_REQUEST.intake.formulation),
        },
      },
    ])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Vấn đề hiện tại')
    expect(html).toContain('Mất ngủ kéo dài 3 tháng')
  })

  it('formulation hỏng → hiện callout chưa có bản nháp, không crash', () => {
    setPendingRequests([
      {
        ...NARRATIVE_ONLY_REQUEST,
        intake: { ...NARRATIVE_ONLY_REQUEST.intake, formulation: '{không phải JSON' },
      },
    ])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('chưa có bản nháp đánh giá 5P')
  })

  it('đếm cờ khủng hoảng từ formulation rủi ro cao và câu trả lời an toàn', () => {
    setPendingRequests([NARRATIVE_ONLY_REQUEST, HIGH_RISK_REQUEST])
    renderDom(<SupervisorQueuePage />)
    expect(screen.getAllByText('Cờ khủng hoảng').length).toBeGreaterThan(0)
    const statTile = (caption) =>
      screen.getByText(caption, { selector: 'span.truncate' }).closest('div.cbt-surface')
    expect(statTile('Cờ khủng hoảng').textContent).toContain('1')
    expect(statTile('Chờ duyệt').textContent).toContain('2')
  })
})

/**
 * Lịch sử gợi ý AI thay cho "ranked fallback".
 *
 * Supervisor xem đúng những gì AI đề xuất tại thời điểm bệnh nhân chọn, thay
 * vì gọi lại xếp hạng với dữ liệu hiện tại.
 */
describe('SupervisorQueuePage — lịch sử gợi ý AI', () => {
  it('đọc lịch sử gợi ý theo id yêu cầu thay vì gọi xếp hạng lại', () => {
    recommendationCalls.length = 0
    setRecommendationRuns([RUN_WITH_MATCH])
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    renderWithRouter(<SupervisorQueuePage />)
    expect(recommendationCalls).toContain('cr-2')
    setRecommendationRuns([])
  })

  it('hiện từng lượt gợi ý với thứ hạng, giải thích và trạng thái đủ điều kiện', () => {
    setRecommendationRuns([RUN_WITH_MATCH])
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    // renderToString chèn comment node giữa text ("(1)") → query DOM thật.
    renderDom(<SupervisorQueuePage />)
    expect(screen.getByRole('heading', { name: /Lịch sử gợi ý AI/ })).toHaveTextContent(
      'Lịch sử gợi ý AI (1)',
    )
    expect(screen.getByText('BS. Nguyễn C')).toBeInTheDocument()
    expect(screen.getByText('Chuyên môn khớp nhu cầu mất ngủ.')).toBeInTheDocument()
    expect(screen.getByText('Đủ điều kiện')).toBeInTheDocument()
    expect(screen.getByText('Chưa đủ điều kiện')).toBeInTheDocument()
    expect(screen.getByText(/phiên bản đánh giá: iv-7/)).toBeInTheDocument()
    setRecommendationRuns([])
  })

  it('không có lịch sử → nói rõ và vẫn cho đề xuất từ danh sách chung', () => {
    setRecommendationRuns([])
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Chưa có lịch sử gợi ý AI')
  })
})
