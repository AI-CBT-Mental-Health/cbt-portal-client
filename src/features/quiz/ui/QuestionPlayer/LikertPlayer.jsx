/**
 * @file LikertPlayer — rating scale player.
 */

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function LikertPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  return (
    <QuestionPlayerShell
      question={question}
      index={index}
      userAnswer={userAnswer}
      onAnswer={onAnswer}
      showFeedback={showFeedback}
      isCorrect={isCorrect}
    >
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${(question.scale ?? []).length}, 1fr)` }}
      >
        {(question.scale ?? []).map((label, i) => {
          const isSelected = userAnswer === i || userAnswer === label
          return (
            <Button
              key={i}
              variant="ghost"
              aria-pressed={isSelected}
              onClick={() => onAnswer(i)}
              disabled={showFeedback}
              className={cn(
                'h-auto flex-col gap-1 whitespace-normal rounded-xl border-2 p-2 text-xs font-normal hover:bg-transparent disabled:opacity-100',
                isSelected && !showFeedback && 'border-brand-500 bg-brand-50 hover:bg-brand-50',
                !isSelected &&
                  !showFeedback &&
                  'border-[var(--color-border)] hover:border-brand-300',
                showFeedback && 'cursor-default',
              )}
            >
              <span className="text-lg font-bold">{i + 1}</span>
              <span className="text-center leading-tight">{label}</span>
            </Button>
          )
        })}
      </div>
    </QuestionPlayerShell>
  )
}
