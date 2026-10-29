/**
 * @file OrderingPlayer — drag/reorder list player.
 */

import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { useState } from 'react'

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'


export function OrderingPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const userOrder = userAnswer || question.correctOrder // start with given order
  const [items, setItems] = useState(() => {
    // Try to find items by order
    return userOrder.map((id) => question.items.find((it) => it.id === id) || { id, text: '?' })
  })

  const move = (i, dir) => {
    if (showFeedback) return
    const newItems = [...items]
    const j = i + dir
    if (j < 0 || j >= items.length) return
    ;[newItems[i], newItems[j]] = [newItems[j], newItems[i]]
    setItems(newItems)
    onAnswer(newItems.map((it) => it.id))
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
      <p className="text-xs text-[var(--color-muted)]">Dùng ↑↓ để sắp xếp đúng thứ tự</p>
      <div className="space-y-1.5">
        {items.map((item, i) => {
          const correctItemId = question.correctOrder[i]
          const isThisCorrect = showFeedback && item.id === correctItemId
          return (
            <div
              key={item.id}
              className={cn(
                'flex items-center gap-2 rounded-md border-2 p-2 text-sm',
                isThisCorrect && 'border-emerald-500 bg-emerald-50',
                showFeedback && !isThisCorrect && 'border-red-500 bg-red-50',
                !showFeedback && 'border-[var(--color-border)]',
              )}
            >
              <GripVertical className="h-4 w-4 text-[var(--color-muted)]" />
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-700">
                {i + 1}
              </span>
              <span className="flex-1">{item.text}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => move(i, -1)}
                disabled={i === 0 || showFeedback}
                className="h-7 w-7"
                aria-label="Lên"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => move(i, 1)}
                disabled={i === items.length - 1 || showFeedback}
                className="h-7 w-7"
                aria-label="Xuống"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
            </div>
          )
        })}
      </div>
    </QuestionPlayerShell>
  )
}
