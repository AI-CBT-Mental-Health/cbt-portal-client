/**
 * @file WordBankEditor — Word bank fill editor.
 */

import { X } from 'lucide-react'

import { Button, Input, Textarea } from '@/components/ui'

import { QuestionShell } from './QuestionShell'

export function WordBankEditor({ question, onChange, onRemove, index }) {
  return (
    <QuestionShell
      question={question}
      type="wordbank"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--color-muted)]">
          Câu có chỗ trống (dùng ___ cho mỗi blank)
        </label>
        <Textarea
          value={question.text}
          onChange={(e) => onChange({ text: e.target.value })}
          placeholder="VD: Tôi ___ ___ học"
          rows={2}
          className="font-mono text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--color-muted)]">Word pool (cách nhau bằng dấu phẩy)</label>
        <Input
          value={question.wordPool.join(', ')}
          onChange={(e) => onChange({ wordPool: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
          placeholder="tôi, đi, nhà, học, trường"
          className="h-8 text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--color-muted)]">
          Thứ tự ĐÚNG (cách nhau bằng dấu phẩy)
        </label>
        <Input
          value={question.correctSequence.join(', ')}
          onChange={(e) =>
            onChange({ correctSequence: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
          }
          placeholder="đi, nhà"
          className="h-8 text-sm"
        />
      </div>

      {question.wordPool.length === 0 && (
        <p className="text-xs text-amber-600">⚠ Chưa có word pool</p>
      )}
      {question.correctSequence.length === 0 && (
        <p className="text-xs text-amber-600">⚠ Chưa có correct sequence</p>
      )}
    </QuestionShell>
  )
}
