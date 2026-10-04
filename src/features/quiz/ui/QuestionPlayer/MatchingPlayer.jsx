/**
 * @file MatchingPlayer — drag pairs together.
 * Simple implementation: select left then right.
 */

import { useState } from 'react'
import { Link2 } from 'lucide-react'

import { cn } from '@/lib/utils'

import { QuestionPlayerShell } from './QuestionPlayerShell'

export function MatchingPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const [selectedLeft, setSelectedLeft] = useState(null)
  const mapping = userAnswer || {}

  // Shuffle right column (only at first render)
  const rightItems = question.shuffleRight ? shuffleArray(question.pairs) : question.pairs

  const handleLeftClick = (pair) => {
    if (showFeedback) return
    setSelectedLeft(pair.id === selectedLeft ? null : pair.id)
  }

  const handleRightClick = (rightPair) => {
    if (showFeedback) return
    if (selectedLeft) {
      const next = { ...mapping, [selectedLeft]: rightPair.id }
      onAnswer(next)
      setSelectedLeft(null)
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
      <p className="text-xs text-[var(--color-muted)]">Click cột trái → click cột phải tương ứng</p>
      <div className="grid grid-cols-2 gap-2">
        {/* Left column */}
        <div className="space-y-1.5">
          {question.pairs.map((pair) => {
            const mapped = mapping[pair.id]
            const isThisCorrect = showFeedback && mapped === pair.id
            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => handleLeftClick(pair)}
                disabled={showFeedback}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md border-2 p-2 text-sm transition',
                  selectedLeft === pair.id && 'border-brand-500 bg-brand-50',
                  isThisCorrect && 'border-emerald-500 bg-emerald-50',
                  showFeedback && !isThisCorrect && mapped && 'border-red-500 bg-red-50',
                  !selectedLeft && !isThisCorrect && 'border-[var(--color-border)] hover:border-brand-300',
                )}
              >
                <Link2 className="h-3 w-3" />
                <span className="flex-1 text-left">{pair.left}</span>
                {mapped && <span className="text-[10px] text-[var(--color-muted)]">→</span>}
              </button>
            )
          })}
        </div>
        {/* Right column */}
        <div className="space-y-1.5">
          {rightItems.map((pair) => {
            const matchedLeft = Object.keys(mapping).find((leftId) => mapping[leftId] === pair.id)
            const isThisCorrect = showFeedback && matchedLeft === pair.id
            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => handleRightClick(pair)}
                disabled={showFeedback || !selectedLeft}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md border-2 p-2 text-sm transition',
                  matchedLeft && !showFeedback && 'border-brand-300 bg-brand-50',
                  isThisCorrect && 'border-emerald-500 bg-emerald-50',
                  showFeedback && !isThisCorrect && matchedLeft && 'border-red-500 bg-red-50',
                  !matchedLeft && !isThisCorrect && 'border-[var(--color-border)] hover:border-brand-300',
                  !selectedLeft && !matchedLeft && 'opacity-60',
                )}
              >
                <span className="flex-1 text-left">{pair.right}</span>
              </button>
            )
          })}
        </div>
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
