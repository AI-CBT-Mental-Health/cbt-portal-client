/**
 * @file OrderingPlayer — drag/reorder list player.
 */

import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { useState } from 'react'

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

export function OrderingPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  // BE xoá đáp án (`correctOrder`) khỏi payload trước khi gửi client, nên
  // thứ tự khởi tạo phải lấy từ danh sách `items` chứ không từ đáp án.
  const items = question.items ?? []
  const userOrder = userAnswer && userAnswer.length ? userAnswer : items.map((it) => it.id)
  const [orderedItems, setItems] = useState(() =>
    userOrder.map((id) => items.find((it) => it.id === id) || { id, text: '?' }),
  )

  const move = (i, dir) => {
    if (showFeedback) return
    const newItems = [...orderedItems]
    const j = i + dir
    if (j < 0 || j >= newItems.length) return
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
        {orderedItems.map((item, i) => {
          // `correctOrder` bị BE xoá khỏi payload nên không có sẵn ở client —
          // không có thứ tự đúng thì không tô màu đỏ/ xanh từng dòng.
          const correctItemId = question.correctOrder?.[i]
          const isThisCorrect =
            showFeedback && correctItemId !== undefined && item.id === correctItemId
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
                disabled={i === orderedItems.length - 1 || showFeedback}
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
