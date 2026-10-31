/**
 * @file TrueFalseEditor — True/False question editor.
 */

import { CheckCircle2, XCircle } from 'lucide-react'

import { QuestionShell } from './QuestionShell'

import { Button, Input } from '@/components/ui'
import { cn } from '@/lib/utils'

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
        <span className="text-xs font-semibold text-[var(--color-muted)]">Đáp án đúng</span>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            aria-pressed={question.correct === true}
            onClick={() => onChange({ correct: true })}
            className={cn(
              'h-auto flex-1 gap-2 border-2 p-3 text-sm font-bold',
              question.correct === true
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700 hover:bg-emerald-50'
                : 'border-[var(--color-border)] text-[var(--color-muted)] hover:border-emerald-300 hover:bg-transparent',
            )}
          >
            <CheckCircle2 className="h-4 w-4" />
            {question.trueLabel || 'Đúng'}
          </Button>
          <Button
            variant="ghost"
            aria-pressed={question.correct === false}
            onClick={() => onChange({ correct: false })}
            className={cn(
              'h-auto flex-1 gap-2 border-2 p-3 text-sm font-bold',
              question.correct === false
                ? 'border-red-500 bg-red-50 text-red-700 hover:bg-red-50'
                : 'border-[var(--color-border)] text-[var(--color-muted)] hover:border-red-300 hover:bg-transparent',
            )}
          >
            <XCircle className="h-4 w-4" />
            {question.falseLabel || 'Sai'}
          </Button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            value={question.trueLabel || ''}
            onChange={(e) => onChange({ trueLabel: e.target.value })}
            placeholder="Nhãn 'Đúng'"
            aria-label="Nhãn cho đáp án Đúng"
            className="h-8 text-xs"
          />
          <Input
            value={question.falseLabel || ''}
            onChange={(e) => onChange({ falseLabel: e.target.value })}
            placeholder="Nhãn 'Sai'"
            aria-label="Nhãn cho đáp án Sai"
            className="h-8 text-xs"
          />
        </div>
      </div>
    </QuestionShell>
  )
}
