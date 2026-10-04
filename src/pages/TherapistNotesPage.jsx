/**
 * @file TherapistNotesPage — "Ghi chú & kết quả".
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
 * Tên tab khớp với sidebar "Ghi chú" (trước đây heading ghi "Hộp thư chấm bài"
 * lệch với menu khiến người dùng tưởng sai trang).
 */

import { FileText, ListChecks } from 'lucide-react'
import { useState } from 'react'

import { Card, CardContent } from '@/components/ui'
import { QuizResultInbox } from '@/features/quiz/ui/QuizResultInbox'
import { SubmissionInbox } from '@/features/treatment/ui/SubmissionInbox'
import { cn } from '@/lib/utils'

const PAGE_TABS = [
  { id: 'submissions', label: 'Bài nộp', icon: FileText },
  { id: 'quiz-results', label: 'Kết quả quiz', icon: ListChecks },
]

/**
 * @returns {import('react').ReactElement}
 */
export function TherapistNotesPage() {
  const [tab, setTab] = useState('submissions')

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Ghi chú</h6>
        <h4>
          Ghi chú & <em>kết quả</em>
        </h4>
        <p>
          Chấm bài tập thủ công và theo dõi kết quả quiz bệnh nhân tự làm.
        </p>
      </div>

      {/* Tab cấp trang */}
      <Card>
        <CardContent className="flex flex-wrap gap-2 p-3">
          <div className="flex gap-2" role="tablist" aria-label="Chọn loại ghi chú">
            {PAGE_TABS.map((t) => {
              const Icon = t.icon
              const isActive = tab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition',
                    isActive
                      ? 'bg-brand-500 text-white'
                      : 'text-[var(--color-muted)] hover:bg-brand-50',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Chỉ render tab đang chọn: giữ 2 tab độc lập về state, chuyển qua lại không
          mất điểm đã chấm dở. */}
      {tab === 'submissions' ? <SubmissionInbox /> : <QuizResultInbox />}
    </div>
  )
}
