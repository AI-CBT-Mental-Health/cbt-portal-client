/**
 * @file MultiSelectPlayer — multi-select player.
 */

import { Check } from 'lucide-react'

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { cn } from '@/lib/utils'


export function MultiSelectPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const selected = Array.isArray(userAnswer) ? userAnswer : []

  const toggle = (id) => {
    if (showFeedback) return
    if (selected.includes(id)) {
      onAnswer(selected.filter((x) => x !== id))
    } else {
      onAnswer([...selected, id])
    }
  }

  return (
    <QuestionPlayerShell
      question={question}
      index={index}
      userAnswer={userAnswer}
      onAnswer={onAnswer}
      showFeedback={showFeedback}
      isCorrect={isCorrect}
    >
      <p className="text-xs text-[var(--color-muted)]">Chọn tất cả đáp án đúng</p>
      <div className="space-y-2">
        {question.options.map((opt, i) => {
          const isSelected = selected.includes(opt.id)
          const isThisCorrect = showFeedback && question.correctOptionIds.includes(opt.id)
          const isThisWrong = showFeedback && isSelected && !question.correctOptionIds.includes(opt.id)
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => toggle(opt.id)}
              disabled={showFeedback}
              className={cn(
                'flex w-full items-center gap-3 rounded-md border-2 p-3 text-left text-sm transition',
                isSelected && !showFeedback && 'border-brand-500 bg-brand-50',
                isThisCorrect && 'border-emerald-500 bg-emerald-50',
                isThisWrong && 'border-red-500 bg-red-50',
                !isSelected && !showFeedback && 'border-[var(--color-border)] hover:border-brand-300',
                showFeedback && 'cursor-default',
              )}
            >
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded border-2',
                  isSelected
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : 'border-[var(--color-border)]',
                )}
              >
                {isSelected && <Check className="h-3.5 w-3.5" />}
              </span>
              <span className="flex-1">{opt.text}</span>
            </button>
          )
        })}
      </div>
    </QuestionPlayerShell>
  )
}
