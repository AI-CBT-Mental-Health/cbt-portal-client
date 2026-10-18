/**
 * @file MemoryGameEditor — memory card game editor.
 */

import { Plus, X } from 'lucide-react'
import { useId } from 'react'


import { QuestionShell } from './QuestionShell'

import { Button, Input } from '@/components/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'


export function MemoryGameEditor({ question, onChange, onRemove, index }) {
  const uid = useId()
  const gridId = `${uid}-grid`
  return (
    <QuestionShell
      question={question}
      type="memory"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="space-y-1.5">
        <label htmlFor={gridId} className="text-xs font-semibold text-[var(--color-muted)]">Kích thước grid</label>
        <Select
          id={gridId}
          value={question.gridSize}
          onValueChange={(v) => onChange({ gridSize: v })}
        >
          <SelectTrigger
            id={gridId}
            className="cbt-input-pill h-8 w-full text-sm"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="2x2">2×2 (4 thẻ - 2 cặp)</SelectItem>
            <SelectItem value="2x3">2×3 (6 thẻ - 3 cặp)</SelectItem>
            <SelectItem value="3x4">3×4 (12 thẻ - 6 cặp)</SelectItem>
            <SelectItem value="4x4">4×4 (16 thẻ - 8 cặp)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-[var(--color-muted)]">Các cặp thẻ</span>
        {question.pairs.map((pair, i) => (
          <div key={pair.id} className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2">
            <Input
              value={pair.face1}
              onChange={(e) => {
                const next = [...question.pairs]
                next[i] = { ...next[i], face1: e.target.value }
                onChange({ pairs: next })
              }}
              placeholder="Mặt 1..."
              className="h-8 text-sm"
            />
            <span className="text-[var(--color-muted)]">⇄</span>
            <Input
              value={pair.face2}
              onChange={(e) => {
                const next = [...question.pairs]
                next[i] = { ...next[i], face2: e.target.value }
                onChange({ pairs: next })
              }}
              placeholder="Mặt 2..."
              className="h-8 text-sm"
            />
            {question.pairs.length > 2 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onChange({ pairs: question.pairs.filter((_, j) => j !== i) })}
                className="h-7 w-7 text-red-500"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        ))}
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
                    face1: '',
                    face2: '',
                  },
                ],
              })
            }
            className="h-7 text-xs"
          >
            <Plus className="mr-1 h-3 w-3" /> Thêm cặp
          </Button>
        )}
      </div>
    </QuestionShell>
  )
}
