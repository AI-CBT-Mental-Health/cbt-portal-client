/**
 * @file TrueFalsePlayer
 */

import { CheckCircle2, XCircle } from 'lucide-react'

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { cn } from '@/lib/utils'


export function TrueFalsePlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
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
        <button
          type="button"
          onClick={() => onAnswer(true)}
          disabled={showFeedback}
          className={cn(
            'flex flex-1 items-center justify-center gap-2 rounded-md border-2 p-4 text-base font-bold transition',
            userAnswer === true && !showFeedback && 'border-brand-500 bg-brand-50',
            showFeedback && question.correct === true && 'border-emerald-500 bg-emerald-50 text-emerald-700',
            showFeedback && question.correct === false && userAnswer === true && 'border-red-500 bg-red-50 text-red-700',
            userAnswer !== true && !showFeedback && 'border-[var(--color-border)] hover:border-emerald-300',
            showFeedback && 'cursor-default',
          )}
        >
          <CheckCircle2 className="h-5 w-5" /> {question.trueLabel || 'Đúng'}
        </button>
        <button
          type="button"
          onClick={() => onAnswer(false)}
          disabled={showFeedback}
          className={cn(
            'flex flex-1 items-center justify-center gap-2 rounded-md border-2 p-4 text-base font-bold transition',
            userAnswer === false && !showFeedback && 'border-brand-500 bg-brand-50',
            showFeedback && question.correct === false && 'border-emerald-500 bg-emerald-50 text-emerald-700',
            showFeedback && question.correct === true && userAnswer === false && 'border-red-500 bg-red-50 text-red-700',
            userAnswer !== false && !showFeedback && 'border-[var(--color-border)] hover:border-red-300',
            showFeedback && 'cursor-default',
          )}
        >
          <XCircle className="h-5 w-5" /> {question.falseLabel || 'Sai'}
        </button>
      </div>
    </QuestionPlayerShell>
  )
}
