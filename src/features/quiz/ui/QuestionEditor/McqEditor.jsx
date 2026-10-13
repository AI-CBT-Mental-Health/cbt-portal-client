/**
 * @file McqEditor — Multiple Choice (single answer) question editor.
 */

import { OptionList, QuestionShell } from './QuestionShell'

export function McqEditor({ question, onChange, onRemove, index }) {
  return (
    <QuestionShell
      question={question}
      type="mcq"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <OptionList
        options={question.options}
        correctId={question.correctOptionId}
        onChange={(patch) => {
          if (Array.isArray(patch)) {
            // Single correct ID passed
            onChange({ correctOptionId: patch[0] })
          } else {
            onChange(patch)
          }
        }}
      />
    </QuestionShell>
  )
}
