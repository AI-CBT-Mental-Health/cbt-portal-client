/**
 * @file TherapistNotesPage — "Ghi chú & kết quả" (editorial redesign Phase 2d).
 *
 * 2 tab, đọc 2 nguồn dữ liệu KHÁC NHAU, cố tình giữ cả hai:
 *
 *   1. "Bài nộp"      → `SubmissionInbox` (chấm tay handout + AI rubric)
 *   2. "Kết quả quiz" → `QuizResultInbox`  (đọc kết quả bệnh nhân tự chấm)
 *
 * VÌ SAO GIỮ TAB CHẤM TAY:
 * Quiz đã tự chấm nên therapist không cần chấm lại, nhưng các bài tập viết tay
 * (Thought Record, ABC, SOLVED…) vẫn cần người đọc và phản hồi bằng lời. Bỏ
 * tab cũ sẽ mất hẳn tính năng đang chạy tốt, nên tab mới bổ sung cạnh bên.
 *
 * Nhân vật chính: bài nộp đang chờ phản hồi. Large title → segmented control
 * chọn nguồn → inbox tương ứng chiếm toàn bộ phần còn lại.
 */

import { useState } from 'react'

import { EditorialHero, EditorialTabBar } from '@/components/ui'
import { SoapDraftPanel } from '@/features/ai/ui/SoapDraftPanel'
import { QuizResultInbox } from '@/features/quiz/ui/QuizResultInbox'
import { SubmissionInbox } from '@/features/treatment/ui/SubmissionInbox'

const PAGE_TABS = [
  { id: 'submissions', label: 'Bài nộp' },
  { id: 'quiz-results', label: 'Kết quả quiz' },
  { id: 'soap', label: 'Ghi chú SOAP' },
]

/**
 * @returns {import('react').ReactElement}
 */
export function TherapistNotesPage() {
  const [tab, setTab] = useState('submissions')

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        className="max-w-none"
        title="Ghi chú &"
        em="kết quả"
        description="Đọc và phản hồi bài tập viết tay, theo dõi kết quả quiz khách hàng tự làm."
      />

      <EditorialTabBar tabs={PAGE_TABS} active={tab} onChange={setTab} />

      {/* Chỉ render tab đang chọn: giữ 2 tab độc lập về state, chuyển qua lại không
          mất điểm đã chấm dở. */}
      <div>
        {tab === 'submissions' ? (
          <SubmissionInbox />
        ) : tab === 'soap' ? (
          <SoapDraftPanel />
        ) : (
          <QuizResultInbox />
        )}
      </div>
    </div>
  )
}
