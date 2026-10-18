/**
 * @file LikertPlayer — rating scale player.
 */

import { QuestionPlayerShell } from './QuestionPlayerShell'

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
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${question.scale.length}, 1fr)` }}>
        {question.scale.map((label, i) => {
          const isSelected = userAnswer === i || userAnswer === label
          return (
            <button
              key={i}
              type="button"
              onClick={() => onAnswer(i)}
              disabled={showFeedback}
              className={cn(
                'flex flex-col items-center gap-1 rounded-md border-2 p-2 text-xs transition',
                isSelected && !showFeedback && 'border-brand-500 bg-brand-50',
                !isSelected && !showFeedback && 'border-[var(--color-border)] hover:border-brand-300',
                showFeedback && 'cursor-default',
              )}
            >
              <span className="text-lg font-bold">{i + 1}</span>
              <span className="text-center leading-tight">{label}</span>
            </button>
          )
        })}
      </div>
    </QuestionPlayerShell>
  )
}
