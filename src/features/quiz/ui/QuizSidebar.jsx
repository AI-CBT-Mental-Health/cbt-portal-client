/**
 * @file QuizSidebar — sticky left column cho QuizPlayer.
 *
 * Mirror react-tailwind-quiz-app/components/question-screen/sidebar.tsx:
 * - Top: brand mini-logo + quiz title
 * - Middle: <CircularTimer />
 * - Bottom: vertical ordered question list
 *
 * Click 1 item → onSelectQuestion(idx).
 * Item answered hiển thị check icon.
 */
import { Brain, Check } from 'lucide-react'

import { CircularTimer } from './CircularTimer'

import { cn } from '@/lib/utils'


/**
 * @param {object} props
 * @param {object[]} props.questions
 * @param {number} props.activeIdx
 * @param {number} props.timer
 * @param {number} props.totalTime
 * @param {string} props.quizTitle
 * @param {(id: number) => void} props.onSelectQuestion
 * @param {(id: string) => boolean} props.isAnswered - check answered by q.id
 */
export function QuizSidebar({
  questions,
  activeIdx,
  timer,
  totalTime,
  quizTitle,
  onSelectQuestion,
  isAnswered,
}) {
  const elapsed = totalTime > 0 ? ((totalTime - timer) / totalTime) * 100 : 0
  const activeNumber = activeIdx + 1

  return (
    <aside className="sticky top-0 hidden h-dvh flex-col gap-8 overflow-hidden bg-[var(--color-surface)] p-6 [mask-image:linear-gradient(to_bottom,black,black,black,transparent)] lg:flex">
      {/* Brand + quiz title */}
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-eduwell text-white shadow-glow-brand">
          <Brain className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted)]">
            CBT Quiz
          </p>
          <p className="truncate text-sm font-bold">{quizTitle}</p>
        </div>
      </div>

      {/* Circular timer (chỉ hiển thị khi quiz có timeLimitSec) */}
      {totalTime > 0 && (
        <div className="flex flex-col items-center gap-2">
          <CircularTimer
            progress={elapsed}
            timeLeft={timer}
            content={`${String(activeNumber).padStart(2, '0')}/${String(questions.length).padStart(2, '0')}`}
          />
          <p className="text-xs font-medium text-[var(--color-muted)]">
            Thời gian còn lại
          </p>
        </div>
      )}

      {/* Progress summary khi không có timer */}
      {totalTime === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-lg bg-brand-50 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-700">
            Tiến độ
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-brand-700">
            {String(activeNumber).padStart(2, '0')}/{String(questions.length).padStart(2, '0')}
          </p>
          <p className="text-xs text-[var(--color-muted)]">
            Không giới hạn thời gian
          </p>
        </div>
      )}

      {/* Question list (scrollable khi nhiều câu) */}
      <ol className="flex-1 space-y-1 overflow-y-auto px-1">
        {questions.map((q, idx) => {
          const isActive = idx === activeIdx
          const answered = isAnswered(q.id)
          return (
            <li key={q.id}>
              <button
                type="button"
                onClick={() => onSelectQuestion(idx)}
                aria-current={isActive ? 'true' : undefined}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition',
                  isActive
                    ? 'bg-brand-50 font-semibold text-brand-700'
                    : 'hover:bg-[var(--color-surface-2)]',
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                    isActive
                      ? 'bg-brand-500 text-white'
                      : answered
                        ? 'bg-emerald-500 text-white'
                        : 'bg-[var(--color-surface-2)] text-[var(--color-muted)]',
                  )}
                >
                  {answered && !isActive ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <span className="flex-1 truncate text-xs">{q.prompt}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </aside>
  )
}