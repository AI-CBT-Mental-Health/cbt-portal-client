/**
 * @file TrueFalsePlayer
 */

import { CheckCircle2, XCircle } from 'lucide-react'

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const CHOICE_BASE =
  'h-auto flex-1 gap-2 rounded-xl border-2 p-4 text-base font-bold hover:bg-transparent disabled:opacity-100 [&_svg]:size-5'

export function TrueFalsePlayer({
  question,
  index,
  userAnswer,
  onAnswer,
  showFeedback,
  isCorrect,
}) {
  return (
    <QuestionPlayerShell
      question={question}
      index={index}
      userAnswer={userAnswer}
      onAnswer={onAnswer}
      showFeedback={showFeedback}
      isCorrect={isCorrect}
    >
      <div className="flex gap-2">
        <Button
          variant="ghost"
          aria-pressed={userAnswer === true}
          onClick={() => onAnswer(true)}
          disabled={showFeedback}
          className={cn(
            CHOICE_BASE,
            userAnswer === true &&
              !showFeedback &&
              'border-brand-500 bg-brand-50 hover:bg-brand-50',
            showFeedback &&
              question.correct === true &&
              'border-emerald-500 bg-emerald-50 text-emerald-700',
            showFeedback &&
              question.correct === false &&
              userAnswer === true &&
              'border-red-500 bg-red-50 text-red-700',
            userAnswer !== true &&
              !showFeedback &&
              'border-[var(--color-border)] hover:border-emerald-300',
            showFeedback && 'cursor-default',
          )}
        >
          <CheckCircle2 /> {question.trueLabel || 'Đúng'}
        </Button>
        <Button
          variant="ghost"
          aria-pressed={userAnswer === false}
          onClick={() => onAnswer(false)}
          disabled={showFeedback}
          className={cn(
            CHOICE_BASE,
            userAnswer === false &&
              !showFeedback &&
              'border-brand-500 bg-brand-50 hover:bg-brand-50',
            showFeedback &&
              question.correct === false &&
              'border-emerald-500 bg-emerald-50 text-emerald-700',
            showFeedback &&
              question.correct === true &&
              userAnswer === false &&
              'border-red-500 bg-red-50 text-red-700',
            userAnswer !== false &&
              !showFeedback &&
              'border-[var(--color-border)] hover:border-red-300',
            showFeedback && 'cursor-default',
          )}
        >
          <XCircle /> {question.falseLabel || 'Sai'}
        </Button>
      </div>
    </QuestionPlayerShell>
  )
}
