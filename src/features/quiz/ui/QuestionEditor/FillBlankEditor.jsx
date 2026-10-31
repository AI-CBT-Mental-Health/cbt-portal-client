/**
 * @file FillBlankEditor — Fill in the blank editor.
 * Dùng ___ để đánh dấu blank trong text.
 */

import { Plus, X } from 'lucide-react'
import { useId } from 'react'

import { QuestionShell } from './QuestionShell'

import { Button, Checkbox, Input, Textarea } from '@/components/ui'

export function FillBlankEditor({ question, onChange, onRemove, index }) {
  const uid = useId()
  const textId = `${uid}-text`
  return (
    <QuestionShell
      question={question}
      type="fillblank"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="space-y-1.5">
        <label htmlFor={textId} className="text-xs font-semibold text-[var(--color-muted)]">
          Đoạn văn (dùng ___ để đánh dấu chỗ trống)
        </label>
        <Textarea
          id={textId}
          value={question.text}
          onChange={(e) => onChange({ text: e.target.value })}
          placeholder="VD: Con ___ chó ___ nhà"
          rows={3}
          className="font-mono text-sm"
        />
        <p className="text-[11px] text-[var(--color-muted)]">
          Số ___ trong text phải khớp với số đáp án bên dưới.
        </p>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-[var(--color-muted)]">
          Đáp án cho từng blank
        </span>
        {question.blanks.map((blank, i) => (
          <div key={blank.id} className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-700">
              {i + 1}
            </span>
            <Input
              value={blank.correctAnswers.join(' / ')}
              onChange={(e) => {
                const next = [...question.blanks]
                next[i] = {
                  ...next[i],
                  correctAnswers: e.target.value
                    .split('/')
                    .map((s) => s.trim())
                    .filter(Boolean),
                }
                onChange({ blanks: next })
              }}
              placeholder="đáp án 1 / đáp án 2 (cách nhau bằng /)"
              className="h-8 text-sm"
            />
            <label
              htmlFor={`${uid}-case-${blank.id}`}
              className="flex items-center gap-1 text-[11px] text-[var(--color-muted)]"
            >
              <Checkbox
                id={`${uid}-case-${blank.id}`}
                checked={blank.caseSensitive}
                onCheckedChange={(v) => {
                  const next = [...question.blanks]
                  next[i] = { ...next[i], caseSensitive: v === true }
                  onChange({ blanks: next })
                }}
              />
              Case
            </label>
            {question.blanks.length > 1 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onChange({ blanks: question.blanks.filter((_, j) => j !== i) })}
                className="h-7 w-7 text-red-500"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        ))}
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            onChange({
              blanks: [
                ...question.blanks,
                {
                  id: `${question.id}-b${question.blanks.length + 1}-${Date.now()}`,
                  correctAnswers: [''],
                  caseSensitive: false,
                },
              ],
            })
          }
          className="h-7 text-xs"
        >
          <Plus className="mr-1 h-3 w-3" /> Thêm blank
        </Button>
      </div>
    </QuestionShell>
  )
}
