/**
 * @file AudioPromptEditor — audio question editor (delegates answer to embedded type).
 */

import { useId } from 'react'

import { Input, Textarea } from '@/components/ui'

import { OptionList, QuestionShell } from './QuestionShell'

export function AudioPromptEditor({ question, onChange, onRemove, index }) {
  const uid = useId()
  const audioId = `${uid}-audio`
  const transcriptId = `${uid}-transcript`
  const answerTypeId = `${uid}-answer-type`
  return (
    <QuestionShell
      question={question}
      type="audio"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="space-y-1.5">
        <label htmlFor={audioId} className="text-xs font-semibold text-[var(--color-muted)]">URL Audio *</label>
        <Input
          id={audioId}
          value={question.audio}
          onChange={(e) => onChange({ audio: e.target.value })}
          placeholder="/audio/relaxation.mp3 hoặc URL"
          className="h-8 text-sm"
        />
      </div>

      {question.audio && (
        // eslint-disable-next-line jsx-a11y/media-has-caption -- audio mô tả tình huống CBT, không phải lời thoại người nên không có track phụ đề.
        <audio controls className="h-10 w-full">
          <source src={question.audio} />
        </audio>
      )}

      <div className="space-y-1.5">
        <label htmlFor={transcriptId} className="text-xs font-semibold text-[var(--color-muted)]">Transcript (tùy chọn)</label>
        <Textarea
          id={transcriptId}
          value={question.transcript || ''}
          onChange={(e) => onChange({ transcript: e.target.value })}
          placeholder="Lời thoại trong audio..."
          rows={2}
          className="text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={answerTypeId} className="text-xs font-semibold text-[var(--color-muted)]">Dạng câu trả lời</label>
        <select
          id={answerTypeId}
          value={question.answerType}
          onChange={(e) => {
            const t = e.target.value
            onChange({
              answerType: t,
              answer:
                t === 'mcq'
                  ? { type: 'mcq', options: [], correctOptionId: '' }
                  : t === 'multi'
                    ? { type: 'multi', options: [], correctOptionIds: [] }
                    : t === 'truefalse'
                      ? { type: 'truefalse', correct: true }
                      : { type: 'fillblank', text: '', blanks: [] },
            })
          }}
          className="cbt-input-pill h-8 w-full text-sm"
        >
          <option value="mcq">MCQ</option>
          <option value="multi">Multi-select</option>
          <option value="truefalse">True/False</option>
          <option value="fillblank">Fill in blank</option>
        </select>
      </div>

      {/* Embed answer editor */}
      {question.answerType === 'mcq' && question.answer && (
        <div className="rounded-md border bg-brand-50/30 p-2">
          <p className="mb-2 text-xs font-semibold text-[var(--color-muted)]">Đáp án MCQ</p>
          <OptionList
            options={question.answer.options}
            correctId={question.answer.correctOptionId}
            onChange={(patch) => {
              if (Array.isArray(patch)) {
                onChange({ answer: { ...question.answer, correctOptionId: patch[0] } })
              } else {
                onChange({ answer: { ...question.answer, ...patch } })
              }
            }}
          />
        </div>
      )}
    </QuestionShell>
  )
}
