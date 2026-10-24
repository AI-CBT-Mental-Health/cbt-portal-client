/**
 * @file AudioPromptEditor — audio question editor (delegates answer to embedded type).
 */

import { useId } from 'react'

import { OptionList, QuestionShell } from './QuestionShell'

import { Input, Textarea } from '@/components/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'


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
        <Select
          id={answerTypeId}
          value={question.answerType}
          onValueChange={(t) => {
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
        >
          <SelectTrigger
            id={answerTypeId}
            className="cbt-input-pill h-8 w-full text-sm"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="mcq">MCQ</SelectItem>
            <SelectItem value="multi">Trắc nghiệm nhiều lựa chọn</SelectItem>
            <SelectItem value="truefalse">Đúng/Sai</SelectItem>
            <SelectItem value="fillblank">Điền vào chỗ trống</SelectItem>
          </SelectContent>
        </Select>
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
