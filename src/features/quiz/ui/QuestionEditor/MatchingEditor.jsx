/**
 * @file MatchingEditor — pair matching question editor.
 */

import { Plus, X } from 'lucide-react'

import { Button, Input } from '@/components/ui'

import { QuestionShell } from './QuestionShell'

export function MatchingEditor({ question, onChange, onRemove, index }) {
  return (
    <QuestionShell
      question={question}
      type="matching"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--color-muted)]">Các cặp nối</label>
        <div className="space-y-1.5">
          {question.pairs.map((pair, i) => (
            <div key={pair.id} className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2">
              <Input
                value={pair.left}
                onChange={(e) => {
                  const next = [...question.pairs]
                  next[i] = { ...next[i], left: e.target.value }
                  onChange({ pairs: next })
                }}
                placeholder="Cột trái..."
                className="h-8 text-sm"
              />
              <span className="text-[var(--color-muted)]">→</span>
              <Input
                value={pair.right}
                onChange={(e) => {
                  const next = [...question.pairs]
                  next[i] = { ...next[i], right: e.target.value }
                  onChange({ pairs: next })
                }}
                placeholder="Cột phải..."
                className="h-8 text-sm"
              />
              {question.pairs.length > 2 && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    onChange({ pairs: question.pairs.filter((_, j) => j !== i) })
                  }
                  className="h-7 w-7 text-red-500"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          ))}
        </div>
        {question.pairs.length < 8 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              onChange({
                pairs: [
                  ...question.pairs,
                  {
                    id: `${question.id}-p${question.pairs.length + 1}-${Date.now()}`,
                    left: '',
                    right: '',
                  },
                ],
              })
            }
            className="h-7 text-xs"
          >
            <Plus className="mr-1 h-3 w-3" /> Thêm cặp
          </Button>
        )}
        <label className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
          <input
            type="checkbox"
            checked={question.shuffleRight}
            onChange={(e) => onChange({ shuffleRight: e.target.checked })}
            className="accent-brand-500"
          />
          Xáo trộn cột phải khi hiển thị
        </label>
      </div>
    </QuestionShell>
  )
}
