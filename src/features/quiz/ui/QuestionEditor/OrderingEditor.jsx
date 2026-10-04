/**
 * @file OrderingEditor — drag to order editor.
 */

import { GripVertical, Plus, X } from 'lucide-react'

import { Button, Input } from '@/components/ui'

import { QuestionShell } from './QuestionShell'

export function OrderingEditor({ question, onChange, onRemove, index }) {
  const reorderUp = (i) => {
    if (i === 0) return
    const newOrder = [...question.correctOrder]
    ;[newOrder[i - 1], newOrder[i]] = [newOrder[i], newOrder[i - 1]]
    onChange({ correctOrder: newOrder })
  }

  return (
    <QuestionShell
      question={question}
      type="ordering"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--color-muted)]">
          Items — sắp xếp theo thứ tự ĐÚNG (↑↓)
        </label>
        <div className="space-y-1.5">
          {question.correctOrder.map((itemId, i) => {
            const item = question.items.find((it) => it.id === itemId) || { text: '?' }
            return (
              <div key={itemId} className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[10px] font-bold text-brand-700">
                  {i + 1}
                </span>
                <GripVertical className="h-4 w-4 text-[var(--color-muted)]" />
                <Input
                  value={item.text}
                  onChange={(e) => {
                    const next = question.items.map((it) =>
                      it.id === itemId ? { ...it, text: e.target.value } : it,
                    )
                    onChange({ items: next })
                  }}
                  placeholder={`Mục ${i + 1}...`}
                  className="h-8 flex-1 text-sm"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => reorderUp(i)}
                  disabled={i === 0}
                  className="h-7 w-7 p-0"
                  aria-label="Lên"
                >
                  ↑
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => reorderUp(i + 1)}
                  disabled={i === question.correctOrder.length - 1}
                  className="h-7 w-7 p-0"
                  aria-label="Xuống"
                >
                  ↓
                </Button>
                {question.items.length > 2 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      onChange({
                        items: question.items.filter((it) => it.id !== itemId),
                        correctOrder: question.correctOrder.filter((id) => id !== itemId),
                      })
                    }}
                    className="h-7 w-7 text-red-500"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            )
          })}
        </div>
        {question.items.length < 10 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const newId = `${question.id}-i${question.items.length + 1}-${Date.now()}`
              onChange({
                items: [...question.items, { id: newId, text: '' }],
                correctOrder: [...question.correctOrder, newId],
              })
            }}
            className="h-7 text-xs"
          >
            <Plus className="mr-1 h-3 w-3" /> Thêm mục
          </Button>
        )}
      </div>
    </QuestionShell>
  )
}
