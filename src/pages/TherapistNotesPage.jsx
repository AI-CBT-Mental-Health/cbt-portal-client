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
 * Editorial redesign:
 *  - Bỏ hero cũ (cbt-section-heading) → EditorialHero serif 44px + em.
 *  - Bỏ <Card> bao tab switcher → EditorialTabBar underline.
 *  - Feature component (`SubmissionInbox` / `QuizResultInbox`) giữ nguyên —
 *    out of scope (đụng vào nhiều state, không phải editorial issue).
 */

import { useState } from 'react'

import {
  EditorialHero,
  EditorialTabBar,
} from '@/components/ui'
import { QuizResultInbox } from '@/features/quiz/ui/QuizResultInbox'
import { SubmissionInbox } from '@/features/treatment/ui/SubmissionInbox'

const PAGE_TABS = [
  { id: 'submissions', label: 'Bài nộp' },
  { id: 'quiz-results', label: 'Kết quả quiz' },
]

/**
 * @returns {import('react').ReactElement}
 */
export function TherapistNotesPage() {
  const [tab, setTab] = useState('submissions')

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Ghi chú."
        title="Ghi chú &"
        em="kết quả"
        description="Chấm bài tập thủ công và theo dõi kết quả quiz bệnh nhân tự làm."
        cta={{ label: 'Hôm nay', href: '/therapist/dashboard' }}
      />

      <EditorialTabBar
        tabs={PAGE_TABS}
        active={tab}
        onChange={setTab}
      />

      {/* Chỉ render tab đang chọn: giữ 2 tab độc lập về state, chuyển qua lại không
          mất điểm đã chấm dở. Feature component giữ nguyên (out of scope). */}
      <div className="pt-2">
        {tab === 'submissions' ? <SubmissionInbox /> : <QuizResultInbox />}
      </div>
    </div>
  )
}
