/**
 * @file MultiSelectEditor — Multi-answer question editor.
 */

import { OptionList, QuestionShell } from './QuestionShell'

export function MultiSelectEditor({ question, onChange, onRemove, index }) {
  return (
    <QuestionShell
      question={question}
      type="multi"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <p className="text-xs text-[var(--color-muted)]">Click nhiều đáp án để đánh dấu đúng</p>
      <OptionList
        options={question.options}
        correctId={question.correctOptionIds}
        allowMultiple
        onChange={(patch) => {
          if (Array.isArray(patch)) {
            onChange({ correctOptionIds: patch })
          } else {
            onChange(patch)
          }
        }}
      />
    </QuestionShell>
  )
}
