/**
 * @file WordBankPlayer — pick words from pool to fill blanks.
 */

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

export function WordBankPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const blanks = question.blanks ?? []
  // BE xoá đáp án (`correctSequence`) khỏi payload nên số chỗ trống phải lấy
  // từ `blanks` chứ không từ đáp án.
  const slotCount = blanks.length || (question.correctSequence?.length ?? 0)
  const sequence = userAnswer && userAnswer.length ? userAnswer : Array(slotCount).fill(null)
  const usedSet = new Set(sequence.filter(Boolean))

  const parts = (question.text ?? '').split('___')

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
              <Button
                variant="ghost"
                onClick={() => sequence[i] && clearSlot(i)}
                disabled={showFeedback}
                aria-label={
                  sequence[i]
                    ? `Chỗ trống ${i + 1}: ${sequence[i]} — bấm để bỏ`
                    : `Chỗ trống ${i + 1}`
                }
                className={cn(
                  'mx-1 h-8 min-w-24 rounded-lg border-2 px-2 align-middle text-sm font-normal disabled:opacity-100',
                  sequence[i]
                    ? 'border-brand-500 bg-white text-brand-700 hover:bg-white'
                    : 'border-dashed border-[var(--color-border)] text-[var(--color-muted)] hover:bg-transparent',
                )}
              >
                {sequence[i] || '___'}
              </Button>
            )}
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {question.wordPool.map((word) => {
          const used = usedSet.has(word)
          return (
            <Button
              key={word}
              variant="ghost"
              onClick={() => {
                // Find first empty slot
                const slotIdx = sequence.findIndex((s) => !s)
                if (slotIdx >= 0) fillSlot(slotIdx, word)
              }}
              disabled={used || showFeedback}
              className={cn(
                'h-auto rounded-full border-2 px-3 py-1 text-xs font-semibold',
                used
                  ? 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-muted)] opacity-50'
                  : 'border-brand-300 bg-white text-brand-700 hover:bg-brand-100',
                showFeedback && 'cursor-default',
              )}
            >
              {word}
            </Button>
          )
        })}
      </div>
    </QuestionPlayerShell>
  )
}
