/**
 * @file VideoPromptEditor — video question editor.
 */

import { useId } from 'react'

import { Input } from '@/components/ui'

import { OptionList, QuestionShell } from './QuestionShell'

export function VideoPromptEditor({ question, onChange, onRemove, index }) {
  const uid = useId()
  const videoId = `${uid}-video`
  const pauseId = `${uid}-pause`
  const answerTypeId = `${uid}-answer-type`
  return (
    <QuestionShell
      question={question}
      type="video"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="space-y-1.5">
        <label htmlFor={videoId} className="text-xs font-semibold text-[var(--color-muted)]">URL Video *</label>
        <Input
          id={videoId}
          value={question.video}
          onChange={(e) => onChange({ video: e.target.value })}
          placeholder="/videos/intro.mp4 hoặc YouTube URL"
          className="h-8 text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={pauseId} className="text-xs font-semibold text-[var(--color-muted)]">
          Auto-pause tại giây thứ (tùy chọn)
        </label>
        <Input
          id={pauseId}
          type="number"
          value={question.pauseAtSec || ''}
          onChange={(e) => onChange({ pauseAtSec: Number(e.target.value) || undefined })}
          placeholder="VD: 30"
          className="h-8 text-sm"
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
