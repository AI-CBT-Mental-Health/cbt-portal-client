/**
 * @file FlashcardPlayer — flip card 2-sided.
 */

import { useState } from 'react'
import { RotateCw } from 'lucide-react'

import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

import { QuestionPlayerShell } from './QuestionPlayerShell'

export function FlashcardPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const [flipped, setFlipped] = useState(false)
  const remembered = userAnswer === true
  const forgot = userAnswer === false

  return (
    <QuestionPlayerShell
      question={question}
      index={index}
      userAnswer={userAnswer}
      onAnswer={onAnswer}
      showFeedback={showFeedback}
      isCorrect={isCorrect}
    >
      <button
        type="button"
        onClick={() => setFlipped(!flipped)}
        className={cn(
          'relative flex h-40 w-full items-center justify-center rounded-lg border-2 p-4 text-center text-lg font-semibold transition',
          'border-brand-300 bg-gradient-to-br from-white to-brand-50 hover:border-brand-500',
        )}
      >
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs uppercase tracking-wider text-[var(--color-muted)]">
            {flipped ? 'Mặt sau' : 'Mặt trước'}
          </span>
          <span>{flipped ? question.back : question.front}</span>
          <RotateCw className="h-3 w-3 text-[var(--color-muted)]" />
        </div>
      </button>
      {!showFeedback && (
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => onAnswer(false)}
          >
            Chưa thuộc
          </Button>
          <Button
            variant="brand"
            className="flex-1"
            onClick={() => onAnswer(true)}
          >
            Đã thuộc
          </Button>
        </div>
      )}
    </QuestionPlayerShell>
  )
}
