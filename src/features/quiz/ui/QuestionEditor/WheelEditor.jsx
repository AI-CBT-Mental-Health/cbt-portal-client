/**
 * @file WheelEditor — spin-the-wheel picker editor.
 */

import { Plus, RotateCw, X } from 'lucide-react'

import { QuestionShell } from './QuestionShell'

import { Button, Input } from '@/components/ui'

const PALETTE = [
  '#dc8cdb',
  '#f6bf9f',
  '#a3d9ff',
  '#b8e6c1',
  '#ffd6a5',
  '#ffadad',
  '#caffbf',
  '#9bf6ff',
]

export function WheelEditor({ question, onChange, onRemove, index }) {
  return (
    <QuestionShell
      question={question}
      type="wheel"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-[var(--color-muted)]">
          Các phân đoạn (segments)
        </span>
        <div className="space-y-1.5">
          {question.segments.map((seg, i) => (
            <div key={seg.id} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-2">
              <Input
                type="color"
                aria-label={`Màu phân đoạn ${i + 1}`}
                value={seg.color}
                onChange={(e) => {
                  const next = [...question.segments]
                  next[i] = { ...next[i], color: e.target.value }
                  onChange({ segments: next })
                }}
                className="h-8 w-8 cursor-pointer rounded-lg p-0.5"
              />
              <Input
                value={seg.text}
                onChange={(e) => {
                  const next = [...question.segments]
                  next[i] = { ...next[i], text: e.target.value }
                  onChange({ segments: next })
                }}
                placeholder={`Phân đoạn ${i + 1}...`}
                className="h-8 text-sm"
              />
              <Input
                type="number"
                value={seg.weight}
                onChange={(e) => {
                  const next = [...question.segments]
                  next[i] = { ...next[i], weight: Number(e.target.value) }
                  onChange({ segments: next })
                }}
                placeholder="Wt"
                min="1"
                className="h-8 w-14 text-center text-xs"
              />
              {question.segments.length > 2 && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    onChange({ segments: question.segments.filter((_, j) => j !== i) })
                  }
                  className="h-7 w-7 text-red-500"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          ))}
        </div>
        {question.segments.length < 12 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              onChange({
                segments: [
                  ...question.segments,
                  {
                    id: `${question.id}-s${question.segments.length + 1}-${Date.now()}`,
                    text: '',
                    color: PALETTE[question.segments.length % PALETTE.length],
                    weight: 1,
                  },
                ],
              })
            }
            className="h-7 text-xs"
          >
            <Plus className="mr-1 h-3 w-3" /> Thêm segment
          </Button>
        )}
        <p className="text-[11px] text-[var(--color-muted)]">
          Wheel picker — random chọn 1 segment, không có đáp án đúng.
        </p>
      </div>
    </QuestionShell>
  )
}
