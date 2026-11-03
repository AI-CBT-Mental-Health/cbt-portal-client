/**
 * @file McqPlayer — multiple choice player.
 */

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Button } from '@/components/ui/button'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { cn } from '@/lib/utils'

export function McqPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  return (
    <QuestionPlayerShell
      question={question}
      index={index}
      userAnswer={userAnswer}
      onAnswer={onAnswer}
      showFeedback={showFeedback}
      isCorrect={isCorrect}
    >
      <div className="space-y-2">
        {(question.options ?? []).map((opt, i) => {
          const selected = userAnswer === opt.id
          const isThisCorrect = showFeedback && opt.id === question.correctOptionId
          const isThisWrong = showFeedback && selected && opt.id !== question.correctOptionId
          return (
            <Button
              key={opt.id}
              variant="ghost"
              aria-pressed={selected}
              onClick={() => onAnswer(opt.id)}
              disabled={showFeedback}
              className={cn(
                'h-auto w-full justify-start gap-3 whitespace-normal rounded-xl border-2 p-3 text-left text-sm font-normal hover:bg-transparent disabled:opacity-100',
                selected && !showFeedback && 'border-brand-500 bg-brand-50',
                isThisCorrect && 'border-emerald-500 bg-emerald-50',
                isThisWrong && 'border-red-500 bg-red-50',
                !selected && !showFeedback && 'border-[var(--color-border)] hover:border-brand-300',
                showFeedback && 'cursor-default',
              )}
            >
              <span
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold',
                  selected
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : 'border-[var(--color-border)] text-[var(--color-muted)]',
                )}
              >
                {String.fromCharCode(65 + i)}
              </span>
              {opt.image && (
                <img
                  src={toCdnUrl(opt.image, { w: 80, h: 80, crop: 'fill' })}
                  alt=""
                  className="h-10 w-10 rounded object-cover"
                />
              )}
              <span className="flex-1">{opt.text}</span>
            </Button>
          )
        })}
      </div>
      {showFeedback && question.explanation && (
        <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
          <strong>Giải thích:</strong> {question.explanation}
        </div>
      )}
    </QuestionPlayerShell>
  )
}
