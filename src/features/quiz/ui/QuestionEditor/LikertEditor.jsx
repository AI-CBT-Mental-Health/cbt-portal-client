/**
 * @file LikertEditor — Likert scale editor (self-reported).
 */

import { Plus, X } from 'lucide-react'

import { Button, Input } from '@/components/ui'

import { QuestionShell } from './QuestionShell'

export function LikertEditor({ question, onChange, onRemove, index }) {
  return (
    <QuestionShell
      question={question}
      type="likert"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--color-muted)]">Các mức đánh giá</label>
        <div className="space-y-1.5">
          {question.scale.map((label, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[10px] font-bold text-brand-700">
                {i + 1}
              </span>
              <Input
                value={label}
                onChange={(e) => {
                  const next = [...question.scale]
                  next[i] = e.target.value
                  onChange({ scale: next })
                }}
                placeholder={`Mức ${i + 1}`}
                className="h-8 text-sm"
              />
              {question.scale.length > 2 && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onChange({ scale: question.scale.filter((_, j) => j !== i) })}
                  className="h-7 w-7 text-red-500"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          ))}
        </div>
        {question.scale.length < 7 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange({ scale: [...question.scale, ''] })}
            className="h-7 text-xs"
          >
            <Plus className="mr-1 h-3 w-3" /> Thêm mức
          </Button>
        )}
        <p className="text-[10px] text-[var(--color-muted)]">
          Likert là self-reported — không có đáp án đúng, chỉ ghi nhận phản hồi.
        </p>
      </div>
    </QuestionShell>
  )
}
