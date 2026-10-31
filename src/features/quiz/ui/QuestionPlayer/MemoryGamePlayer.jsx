/**
 * @file MemoryGamePlayer — flip cards and match pairs.
 */

import { Check } from 'lucide-react'
import { useMemo, useState } from 'react'

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Button } from '@/components/ui/button'
import {
  countMemoryProgress,
  memoryCardIdOf,
  MEMORY_MATCHED,
} from '@/features/quiz/domain/matchingAnswer'
import { cn } from '@/lib/utils'

export function MemoryGamePlayer({
  question,
  index,
  userAnswer,
  onAnswer,
  showFeedback,
  isCorrect,
}) {
  const allCards = useMemo(() => {
    const cards = []
    for (const pair of question.pairs) {
      cards.push({
        id: memoryCardIdOf(pair, 'FIRST'),
        pairId: pair.id,
        face: pair.face1,
        key: `${pair.id}1`,
      })
      cards.push({
        id: memoryCardIdOf(pair, 'SECOND'),
        pairId: pair.id,
        face: pair.face2,
        key: `${pair.id}2`,
      })
    }
    return shuffleArray(cards)
  }, [question.pairs])

  const mapping = useMemo(() => userAnswer || {}, [userAnswer])
  const progress = useMemo(
    () => countMemoryProgress(question.pairs, mapping),
    [question.pairs, mapping],
  )

  const flip = (card) => {
    if (showFeedback) return
    if (mapping[card.id]) return // already flipped/matched

    // Check if first card of pair already flipped
    const pairCard = allCards.find((c) => c.pairId === card.pairId && c.id !== card.id)
    if (mapping[pairCard.id] === 'flipped') {
      // Match! Đánh dấu 'matched' trên CẢ 2 thẻ (grader đọc cả 2).
      onAnswer({
        ...mapping,
        [card.id]: MEMORY_MATCHED,
        [pairCard.id]: MEMORY_MATCHED,
      })
    } else {
      onAnswer({ ...mapping, [card.id]: 'flipped' })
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
      <p className="text-xs text-[var(--color-muted)]">
        Click 2 thẻ cùng cặp để ghép — Match xong 2 thẻ biến mất
      </p>
      <div
        className="grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${parseInt(question.gridSize.split('x')[0])}, minmax(0, 1fr))`,
        }}
      >
        {allCards.map((card) => {
          const isFlipped = mapping[card.id]
          return (
            <Button
              key={card.key}
              variant="ghost"
              onClick={() => flip(card)}
              disabled={showFeedback || Boolean(isFlipped)}
              aria-label={isFlipped ? card.face : 'Thẻ úp'}
              className={cn(
                'h-16 whitespace-normal rounded-lg border-2 p-1 text-center text-xs font-semibold disabled:opacity-100',
                isFlipped === 'matched'
                  ? 'border-emerald-300 bg-emerald-100 text-emerald-700'
                  : isFlipped === 'flipped'
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-[var(--color-border)] bg-white hover:border-brand-300 hover:bg-white',
                showFeedback && 'cursor-default',
              )}
            >
              {isFlipped ? card.face : '?'}
            </Button>
          )
        })}
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-[var(--color-muted)]">
        <span>
          Đã ghép: {progress.matched}/{progress.total} cặp
        </span>
        {progress.complete && !showFeedback && (
          <span className="font-semibold text-emerald-600">Hoàn thành!</span>
        )}
        {showFeedback && (
          <span className={cn('font-semibold', isCorrect ? 'text-emerald-600' : 'text-red-600')}>
            {isCorrect ? (
              <span className="inline-flex items-center gap-1">
                <Check className="h-3 w-3" /> Ghép đúng hết
              </span>
            ) : (
              'Chưa ghép hết'
            )}
          </span>
        )}
      </div>
    </QuestionPlayerShell>
  )
}

function shuffleArray(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
