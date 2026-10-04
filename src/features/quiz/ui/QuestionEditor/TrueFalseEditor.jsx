/**
 * @file TrueFalseEditor — True/False question editor.
 */

import { CheckCircle2, XCircle } from 'lucide-react'

import { cn } from '@/lib/utils'

import { QuestionShell } from './QuestionShell'

export function TrueFalseEditor({ question, onChange, onRemove, index }) {
  return (
    <QuestionShell
      question={question}
      type="truefalse"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--color-muted)]">Đáp án đúng</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onChange({ correct: true })}
            className={cn(
              'flex flex-1 items-center justify-center gap-2 rounded-md border-2 p-3 text-sm font-bold transition',
              question.correct === true
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                : 'border-[var(--color-border)] text-[var(--color-muted)] hover:border-emerald-300',
            )}
          >
            <CheckCircle2 className="h-4 w-4" />
            {question.trueLabel || 'Đúng'}
          </button>
          <button
            type="button"
            onClick={() => onChange({ correct: false })}
            className={cn(
              'flex flex-1 items-center justify-center gap-2 rounded-md border-2 p-3 text-sm font-bold transition',
              question.correct === false
                ? 'border-red-500 bg-red-50 text-red-700'
                : 'border-[var(--color-border)] text-[var(--color-muted)] hover:border-red-300',
            )}
          >
            <XCircle className="h-4 w-4" />
            {question.falseLabel || 'Sai'}
          </button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            value={question.trueLabel || ''}
            onChange={(e) => onChange({ trueLabel: e.target.value })}
            placeholder="Nhãn 'Đúng'"
            className="h-8 rounded-md border border-[var(--color-border)] px-2 text-xs"
          />
          <input
            value={question.falseLabel || ''}
            onChange={(e) => onChange({ falseLabel: e.target.value })}
            placeholder="Nhãn 'Sai'"
            className="h-8 rounded-md border border-[var(--color-border)] px-2 text-xs"
          />
        </div>
      </div>
    </QuestionShell>
  )
}
