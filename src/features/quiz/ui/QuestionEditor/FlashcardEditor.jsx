/**
 * @file FlashcardEditor — two-sided card editor.
 */

import { useId } from 'react'

import { QuestionShell } from './QuestionShell'

import { Input, Textarea } from '@/components/ui'


export function FlashcardEditor({ question, onChange, onRemove, index }) {
  const uid = useId()
  const frontId = `${uid}-front`
  const backId = `${uid}-back`
  return (
    <QuestionShell
      question={question}
      type="flashcard"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor={frontId} className="text-xs font-semibold text-[var(--color-muted)]">Mặt trước (Front)</label>
          <Textarea
            id={frontId}
            value={question.front}
            onChange={(e) => onChange({ front: e.target.value })}
            placeholder="Câu hỏi / thuật ngữ"
            rows={3}
            className="text-sm"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={backId} className="text-xs font-semibold text-[var(--color-muted)]">Mặt sau (Back)</label>
          <Textarea
            id={backId}
            onChange={(e) => onChange({ back: e.target.value })}
            placeholder="Đáp án / định nghĩa"
            rows={3}
            className="text-sm"
          />
        </div>
      </div>
    </QuestionShell>
  )
}
