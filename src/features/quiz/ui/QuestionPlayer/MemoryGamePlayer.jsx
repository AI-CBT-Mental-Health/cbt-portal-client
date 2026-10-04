/**
 * @file MemoryGamePlayer — flip cards and match pairs.
 */

import { useMemo, useState } from 'react'

import { cn } from '@/lib/utils'

import { QuestionPlayerShell } from './QuestionPlayerShell'

export function MemoryGamePlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const allCards = useMemo(() => {
    const cards = []
    for (const pair of question.pairs) {
      cards.push({ id: `${pair.id}-1`, pairId: pair.id, face: pair.face1, key: `${pair.id}1` })
      cards.push({ id: `${pair.id}-2`, pairId: pair.id, face: pair.face2, key: `${pair.id}2` })
    }
    return shuffleArray(cards)
  }, [question.pairs])

  const mapping = userAnswer || {}
  const flipped = Object.keys(mapping)
  const matchedCount = Object.values(mapping).filter((v) => v === v).length // sanity
  const fullMatches = useMemo(() => {
    return Object.entries(mapping).filter(([_, v]) => v === 'matched').length
  }, [mapping])

  const flip = (card) => {
    if (showFeedback) return
    if (mapping[card.id]) return // already flipped/matched

    // Check if first card of pair already flipped
    const pairCard = allCards.find((c) => c.pairId === card.pairId && c.id !== card.id)
    if (mapping[pairCard.id] === 'flipped') {
      // Match!
      onAnswer({
        ...mapping,
        [card.id]: 'matched',
        [pairCard.id]: 'matched',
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
        style={{ gridTemplateColumns: `repeat(${parseInt(question.gridSize.split('x')[0])}, minmax(0, 1fr))` }}
      >
        {allCards.map((card) => {
          const isFlipped = mapping[card.id]
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => flip(card)}
              disabled={showFeedback || isFlipped}
              className={cn(
                'flex h-16 items-center justify-center rounded border-2 p-1 text-center text-xs font-semibold transition',
                isFlipped === 'matched'
                  ? 'border-emerald-300 bg-emerald-100 text-emerald-700'
                  : isFlipped === 'flipped'
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-[var(--color-border)] bg-white hover:border-brand-300',
                showFeedback && 'cursor-default',
              )}
            >
              {isFlipped ? card.face : '?'}
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-xs text-[var(--color-muted)]">
        Đã ghép: {fullMatches / 2}/{question.pairs.length} cặp
      </p>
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