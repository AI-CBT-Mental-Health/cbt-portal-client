import { Check } from 'lucide-react'

import { StepHeading } from './StepHeading'

import { PHQ9_OPTIONS, PHQ9_QUESTIONS } from '@/features/phq9/domain/scoring'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

/**
 * Step 2: PHQ-9. Each question is a card with a four-way segmented control.
 * Segment names are the bare frequency labels, which the e2e page object
 * relies on.
 */
export function Phq9Step({ answers, onAnswer }) {
  const total = PHQ9_QUESTIONS.length
  const answered = Object.keys(answers).length

  return (
    <div className="space-y-6">
      <StepHeading
        title="Trong hai tuần qua, bạn có bao nhiêu lần…"
        description="Đây là bảng hỏi PHQ-9, công cụ sàng lọc trầm cảm được dùng rộng rãi. Không có đáp án đúng. Chọn mức gần nhất với trải nghiệm thật của bạn."
      />

      <p className="px-1 text-sm tabular-nums text-slate-600" role="status">
        {answered}/{total} câu đã trả lời
      </p>

      <ol className="space-y-3" role="list">
        {PHQ9_QUESTIONS.map((q, idx) => {
          const current = answers[q.id]
          return (
            <li key={q.id} role="listitem" className="cbt-surface p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 text-sm font-bold tabular-nums text-brand-700">
                  {idx + 1}
                </span>
                <p className="flex-1 text-[17px] leading-snug text-slate-900">{q.text}</p>
                {current !== undefined ? (
                  <Check
                    className="mt-1 h-4 w-4 shrink-0 text-brand-600"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                ) : null}
              </div>

              <div
                role="group"
                aria-label={`Tần suất câu ${idx + 1}`}
                className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 sm:grid-cols-4"
              >
                {PHQ9_OPTIONS.map((opt) => {
                  const selected = current === opt.value
                  return (
                    <Button
                      key={opt.value}
                      variant="ghost"
                      aria-pressed={selected}
                      onClick={() => onAnswer(q.id, opt.value)}
                      className={cn(
                        'h-auto min-h-11 rounded-xl px-2 py-2 text-sm font-normal leading-tight hover:bg-transparent',
                        selected
                          ? 'bg-white font-semibold text-slate-900 shadow-sm ring-1 ring-black/5 hover:bg-white'
                          : 'text-slate-600',
                      )}
                    >
                      {opt.label}
                    </Button>
                  )
                })}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
