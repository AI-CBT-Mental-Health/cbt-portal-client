/**
 * @file FillBlankPlayer — type into input fields rendered inline with text.
 */

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Input } from '@/components/ui'
import { cn } from '@/lib/utils'

export function FillBlankPlayer({
  question,
  index,
  userAnswer,
  onAnswer,
  showFeedback,
  isCorrect,
}) {
  const values = userAnswer || {}
  const blanks = question.blanks ?? []

  // Split text by ___ placeholders
  const parts = (question.text ?? '').split('___')

  const update = (blankId, value) => {
    onAnswer({ ...values, [blankId]: value })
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
      <div className="rounded-md bg-brand-50/30 p-3 leading-loose">
        {parts.map((part, i) => (
          <span key={i}>
            {part}
            {i < blanks.length && (
              <Input
                value={values[blanks[i].id] || ''}
                onChange={(e) => update(blanks[i].id, e.target.value)}
                disabled={showFeedback}
                className={cn(
                  'mx-1 inline-flex h-8 w-32 align-middle text-sm',
                  showFeedback &&
                    (blanks[i].correctAnswers ?? []).some(
                      (a) => a.toLowerCase() === (values[blanks[i].id] || '').toLowerCase(),
                    ) &&
                    'border-emerald-500 bg-emerald-50',
                )}
              />
            )}
          </span>
        ))}
      </div>
    </QuestionPlayerShell>
  )
}
