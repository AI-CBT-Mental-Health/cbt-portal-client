/**
 * @file WordBankPlayer — pick words from pool to fill blanks.
 */

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Input } from '@/components/ui'
import { cn } from '@/lib/utils'


export function WordBankPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const sequence = userAnswer || Array(question.correctSequence.length).fill(null)
  const usedSet = new Set(sequence.filter(Boolean))

  const parts = question.text.split('___')

  const fillSlot = (slotIdx, word) => {
    const next = [...sequence]
    next[slotIdx] = word
    onAnswer(next)
  }

  const clearSlot = (slotIdx) => {
    const next = [...sequence]
    next[slotIdx] = null
    onAnswer(next)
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
            {i < sequence.length && (
              <button
                type="button"
                onClick={() => sequence[i] && clearSlot(i)}
                disabled={showFeedback}
                className={cn(
                  'mx-1 inline-flex h-8 min-w-24 items-center justify-center rounded border-2 px-2 align-middle text-sm transition',
                  sequence[i]
                    ? 'border-brand-500 bg-white text-brand-700'
                    : 'border-dashed border-[var(--color-border)] text-[var(--color-muted)]',
                )}
              >
                {sequence[i] || '___'}
              </button>
            )}
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {question.wordPool.map((word) => {
          const used = usedSet.has(word)
          return (
            <button
              key={word}
              type="button"
              onClick={() => {
                // Find first empty slot
                const slotIdx = sequence.findIndex((s) => !s)
                if (slotIdx >= 0) fillSlot(slotIdx, word)
              }}
              disabled={used || showFeedback}
              className={cn(
                'rounded-full border-2 px-3 py-1 text-xs font-semibold transition',
                used
                  ? 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-muted)] opacity-50'
                  : 'border-brand-300 bg-white text-brand-700 hover:bg-brand-100',
                showFeedback && 'cursor-default',
              )}
            >
              {word}
            </button>
          )
        })}
      </div>
    </QuestionPlayerShell>
  )
}
