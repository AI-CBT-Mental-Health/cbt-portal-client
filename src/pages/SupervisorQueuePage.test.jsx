import { render, screen, within } from '@testing-library/react'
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
 * node giữa các text node (`0<!-- -->27`). Regex trên chuỗi đó rất dễ
 * "trượt" — trượt khỏi đúng thứ cần bảo vệ. Query theo DOM thật thì không.
 */
function renderDom(element) {
  return render(<MemoryRouter>{element}</MemoryRouter>)
}

/** Ghi lại tham số từng lần gọi hook để assert cờ `enabled` của tab. */
const queueCalls = []

/**
 * Fixture hàng đợi.
 *
 * `pendingRequests` được thay bằng `setPendingRequests` trước khi render —
 * nhờ vậy mỗi test có đúng một bộ hồ sơ, không phụ thuộc thứ tự test.
 */
let pendingRequests = []

/** Tham số `useRankedCounselors` được gọi với — assert cơ sở xếp hạng. */
let rankedCalls = []

/**
 * Ca có bản nháp 5P (narrative-only) — KHÔNG có PHQ-9/GAD-7.
 *
 * Đây là ca đại diện cho luồng mới: client kể câu chuyện, AI sinh formulation
 * 5P, server KHÔNG ghi điểm PHQ-9 (vì không làm bảng hỏi PHQ-9).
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
  intake: {
    phq9Score: null,
    phq9Severity: null,
    phq9Crisis: false,
    gad7Score: null,
    broadGoal: 'Giảm mất ngủ và lo âu buổi tối',
    ageGroup: 'adult',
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
 * Ca có formulation với rủi ro CAO — cờ khủng hoảng phải bật dù
 * `phq9Crisis = false` (không làm PHQ-9 nên không có cờ cũ).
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
  intake: {
    phq9Score: null,
    phq9Severity: null,
    phq9Crisis: false,
    gad7Score: null,
    broadGoal: 'Không rõ',
    ageGroup: 'adult',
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

/** Ca cũ — có PHQ-9 (bảng hỏi), không có formulation. */
const PHQ_ONLY_REQUEST = {
  id: 'cr-1',
  clientId: 'c-001',
  clientName: 'Trần Văn A',
  counselorId: 't-1',
  counselorName: 'BS. Nguyễn B',
  status: 'pending',
  origin: 'client',
  createdAt: '2026-10-13T09:00:00Z',
  intake: {
    phq9Score: 18,
    phq9Severity: 'moderately-severe',
    phq9Crisis: true,
    gad7Score: 12,
    broadGoal: 'Giảm lo âu khi đi làm',
    ageGroup: '25-34',
  },
}

function setPendingRequests(requests) {
  pendingRequests = requests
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
  useSupervisorApprove: () => ({ mutateAsync: async () => {}, isPending: false }),
  useSupervisorReject: () => ({ mutateAsync: async () => {}, isPending: false }),
  explainReviewError: () => '',
}))

vi.mock('@/features/counselors/data/useCounselors', () => ({
  useCounselors: () => ({
    data: {
      counselors: [
        {
          id: 't-2',
          fullName: 'BS. Nguyễn C',
          specialty: ['Lo âu'],
          experience: 8,
          certifications: ['CBT nâng cao'],
          bio: 'Kinh nghiệm hỗ trợ lo âu',
        },
      ],
    },
  }),
  useRankedCounselors: (needs = {}, options = {}) => {
    rankedCalls.push({ needs, options })
    return {
      data: { counselors: [{ id: 't-2', reasons: ['Chuyên môn khớp nhu cầu'] }] },
    }
  },
}))

vi.mock('@/app/providers/toastStore', () => ({
  useToastStore: (selector) => selector({ push: () => {} }),
}))

/**
 * Hàng đợi là nơi DUY NHẤT supervisor xử lý yêu cầu kết nối.
 *
 * Trước đây việc này nằm rải ở `/review` (nút thật) và `/inbox` (nút trả 403)
 * — cùng bảng `connection_requests`, cùng dữ liệu, hai bộ nhãn. Test này giữ
 * cho trang gộp không quay lại trạng thái đó:
 *  - Chỉ 2 tab (việc phải làm / tra cứu lịch sử), không có tab thứ ba trùng.
 *  - Tab "Tất cả" không gọi API khi chưa mở (lịch sử dài).
 *  - Hồ sơ intake hiện ngay trên row để quyết định trên cơ sở lâm sàng.
 *
 * ## Vì sao có ca "narrative-only"
 *
 * Luồng 5P bỏ bảng hỏi PHQ-9: client kể câu chuyện, AI sinh formulation 5P.
 * Ca đó KHÔNG có `phq9Score` / `phq9Severity` (null — không phải 0). Nếu UI
 * vẫn giả định "luôn có điểm PHQ-9", ca này sẽ hiện số 0 / severity tối
 * thiểu — tức là dữ liệu lâm sàng bịa. Đây là ca đại diện (representative)
 * cho hồ sơ thực tế của luồng mới.
 */
describe('SupervisorQueuePage — hàng đợi gộp', () => {
  it('render 2 tab: Chờ duyệt + Tất cả', () => {
    queueCalls.length = 0
    setPendingRequests([PHQ_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Chờ duyệt')
    expect(html).toContain('Tất cả')
    // Nhãn "Đã xử lý" cũ đã bỏ — chỉ còn một nguồn sự thật cho lịch sử.
    expect(html).not.toContain('Đã xử lý (')
  })

  it('tab Tất cả chỉ tải khi được mở', () => {
    queueCalls.length = 0
    setPendingRequests([PHQ_ONLY_REQUEST])
    renderWithRouter(<SupervisorQueuePage />)
    const allCall = queueCalls.find((c) => c.status === 'all')
    expect(allCall).toBeTruthy()
    expect(allCall.enabled).toBe(false)
    // Tab pending luôn tải — đây là việc chính của trang.
    expect(queueCalls.some((c) => c.status === 'pending')).toBe(true)
  })

  it('hiện hồ sơ intake (PHQ-9 / GAD-7 / mục tiêu) cho từng yêu cầu', () => {
    setPendingRequests([PHQ_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Trần Văn A')
    expect(html).toContain('PHQ-9')
    expect(html).toContain('GAD-7')
    expect(html).toContain('Cờ khủng hoảng')
    expect(html).toContain('Giảm lo âu khi đi làm')
  })

  it('có đủ 3 hành động duyệt trên row đang chờ', () => {
    setPendingRequests([PHQ_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Duyệt')
    expect(html).toContain('Đề xuất bác sĩ khác')
    expect(html).toContain('Từ chối')
  })

  it('không nhắc tới route cũ /review hay /inbox', () => {
    setPendingRequests([PHQ_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).not.toContain('/supervisor/review')
    expect(html).not.toContain('/supervisor/inbox')
  })
})

/**
 * Rà soát 5P — trái tim của màn hình duyệt.
 *
 * Supervisor phải đọc được: 5 nhóm yếu tố, giả thuyết CBT, lý do rủi ro,
 * và thông tin còn thiếu — đồng thời luôn biết đây là BẢN NHÁP AI cần
 * chuyên gia có thẩm quyền xem lại.
 */
describe('SupervisorQueuePage — rà soát bản nháp 5P', () => {
  it('hiện đủ 5 nhóm yếu tố 5P, giả thuyết CBT, lý do rủi ro và thông tin còn thiếu', () => {
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)

    // 5 nhóm yếu tố.
    expect(html).toContain('Vấn đề hiện tại')
    expect(html).toContain('Yếu tố dễ có')
    expect(html).toContain('Yếu tố thúc đẩy')
    expect(html).toContain('Yếu tố duy trì')
    expect(html).toContain('Yếu tố bảo vệ')
    // Giả thuyết CBT.
    expect(html).toContain('Giả thuyết CBT')
    expect(html).toContain('Suy nghĩ về hiệu quả công việc kích hoạt lo âu')
    // Lý do rủi ro.
    expect(html).toContain('Mức rủi ro được ghi nhận')
    expect(html).toContain('Không nhắc tới ý định tự hại')
    // Thông tin còn thiếu.
    expect(html).toContain('Chuyên gia có thể hỏi thêm')
    expect(html).toContain('Tần suất uống cà phê buổi tối')
  })

  it('nói rõ đây là bản nháp AI cần chuyên gia có thẩm quyền xem lại', () => {
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('Bản nháp AI, không phải chẩn đoán')
    expect(html).toContain('xem lại')
  })

  /**
   * Regression: ca chỉ có narrative (không làm PHQ-9) không được hiện số 0
   * hay "mức độ tối thiểu" giả — đó là dữ liệu lâm sàng bịa.
   *
   * Test này dùng DOM thật (`render` + query), KHÔNG so khớp chuỗi HTML:
   * `renderToString` chen comment node giữa các text node (`0<!-- -->27`)
   * nên regex trên chuỗi serialize có thể trượt khỏi đúng thứ cần chặn.
   */
  it('ca narrative-only: không hiện điểm 0 hay mức độ tối thiểu giả', () => {
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    renderDom(<SupervisorQueuePage />)

    // Ô PHQ-9: giá trị phải là dấu gạch dài (thiếu dữ liệu), KHÔNG phải 0.
    const phqBox = screen.getByText('PHQ-9').parentElement
    expect(within(phqBox).getByText('—')).toBeTruthy()
    expect(phqBox.textContent).not.toContain('0')
    // Hậu tố "/27" chỉ hiện khi có điểm — không có điểm thì không có "/27".
    expect(phqBox.textContent).not.toContain('/27')
    // Mức null → KHÔNG được tô màu theo thang (emerald = "Nhẹ"). Tô màu
    // "Nhẹ" khi không có điểm là một dạng nói dối khác: nhìn là thấy "tốt".
    expect(phqBox.innerHTML).not.toContain('text-emerald-700')
    expect(phqBox.innerHTML).not.toContain('text-teal-700')

    // Ô GAD-7: tương tự.
    const gadBox = screen.getByText('GAD-7').parentElement
    expect(within(gadBox).getByText('—')).toBeTruthy()
    expect(gadBox.textContent).not.toContain('/21')

    // Ô "Mức độ" (thang PHQ-9) phải là dấu gạch dài — không phải nhãn "Nhẹ"
    // của mức `minimal`. Nhãn "Mức độ" xuất hiện 2 lần (thang PHQ-9 + phần
    // rủi ro của bản nháp 5P) → lấy ô đầu tiên, ô trong khối chỉ số.
    const severityBox = screen.getAllByText('Mức độ')[0].parentElement
    expect(within(severityBox).getByText('—')).toBeTruthy()
    expect(severityBox.textContent).not.toContain('Nhẹ')
  })

  /**
   * Regression: server có thể trả `formulation` là CHUỖI JSON (cột `ntext`).
   *
   * Nếu FE đưa thẳng chuỗi vào `FormulationDraft`, component rơi vào nhánh
   * "AI chưa tạo được bản nháp" — không crash, không báo lỗi, chỉ im lặng mất
   * hồ sơ. Test này chốt việc chuỗi JSON vẫn hiển thị đầy đủ 5P.
   */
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
    expect(html).toContain('Giả thuyết CBT')
    expect(html).toContain('Chuyên gia có thể hỏi thêm')
  })

  /**
   * Chuỗi JSON hỏng → không được crash, và phải nói rõ là CHƯA CÓ bản nháp
   * (thay vì im lặng).
   */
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

  it('giữ PHQ/GAD bổ trợ khi có (không bỏ mất dữ liệu cũ)', () => {
    setPendingRequests([PHQ_ONLY_REQUEST])
    const html = renderWithRouter(<SupervisorQueuePage />)
    expect(html).toContain('PHQ-9')
    expect(html).toContain('18')
    expect(html).toContain('GAD-7')
    expect(html).toContain('12')
  })

  it('đếm cờ khủng hoảng khi formulation rủi ro cao / nguy hiểm tức thì', () => {
    setPendingRequests([NARRATIVE_ONLY_REQUEST, HIGH_RISK_REQUEST])
    renderDom(<SupervisorQueuePage />)
    // Ca high-risk có `phq9Crisis = false` nhưng formulation `level='high'`
    // + `immediateDanger=true` → vẫn phải được tính là cờ khủng hoảng.
    expect(screen.getAllByText('Cờ khủng hoảng').length).toBeGreaterThan(0)
    // Con số trên thẻ thống kê = 1 (chỉ ca high-risk). Query đúng ô thống
    // kê (tile `EditorialStat` chứa caption) thay vì cắt chuỗi HTML — tránh
    // ràng buộc vào ô "Chờ duyệt" (cũng là con số).
    const statTile = (caption) =>
      screen.getByText(caption, { selector: 'span.truncate' }).closest('div.cbt-surface')
    expect(statTile('Cờ khủng hoảng').textContent).toContain('1')
    // Còn thẻ "Chờ duyệt" = 2 yêu cầu — không lẫn sang thẻ khủng hoảng.
    expect(statTile('Chờ duyệt').textContent).toContain('2')
  })
})

/**
 * Cơ sở xếp hạng bác sĩ.
 *
 * Route `/counselors/match/ranked` của staff đang chuyển sang 5P: nó tự đọc
 * formulation của client từ DB, không chấm điểm từ PHQ-9. Vì vậy FE **không
 * được** gửi `phq9Score` làm căn cứ xếp hạng, và **phải** gửi `clientId` —
 * nếu không, server sẽ đọc intake của chính supervisor (role `client` thì mới
 * bị bỏ qua `clientId`).
 */
describe('SupervisorQueuePage — căn cứ xếp hạng bác sĩ', () => {
  it('gửi clientId để server đọc đúng hồ sơ 5P của client', () => {
    rankedCalls.length = 0
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    renderWithRouter(<SupervisorQueuePage />)

    const call = rankedCalls.find((c) => c.needs.clientId === 'c-002')
    expect(call).toBeTruthy()
  })

  it('không gửi điểm PHQ-9 / GAD-7 làm căn cứ xếp hạng', () => {
    rankedCalls.length = 0
    setPendingRequests([PHQ_ONLY_REQUEST])
    renderWithRouter(<SupervisorQueuePage />)

    const call = rankedCalls.find((c) => c.needs.clientId === 'c-001')
    expect(call).toBeTruthy()
    expect(call.needs.phq9Score).toBeUndefined()
    expect(call.needs.gad7Score).toBeUndefined()
  })

  /**
   * `intakeText` phải để trống để server tự đọc narrative thật.
   *
   * Gửi `broadGoal` (một dòng mục tiêu) sẽ ghi đè narrative của bệnh nhân —
   * mà server dùng narrative để suy ra chuyên môn cần thiết. Mục tiêu ngắn
   * làm mất gợi ý mà người bệnh thực sự cần.
   */
  it('không gửi intakeText để server dùng narrative thật của bệnh nhân', () => {
    rankedCalls.length = 0
    setPendingRequests([NARRATIVE_ONLY_REQUEST])
    renderWithRouter(<SupervisorQueuePage />)

    const call = rankedCalls.find((c) => c.needs.clientId === 'c-002')
    expect(call).toBeTruthy()
    expect(call.needs.intakeText).toBeUndefined()
  })
})
