/**
 * @file AudioPromptPlayer — listen then answer.
 */

import { McqPlayer } from './McqPlayer'
import { TrueFalsePlayer } from './TrueFalsePlayer'

import { QuestionPlayerShell } from './QuestionPlayerShell'

export function AudioPromptPlayer(props) {
  const { question } = props
  // Delegate answer to embedded answer type
  if (question.answerType === 'mcq' && question.answer) {
    return (
      <AudioWrapper {...props}>
        <McqPlayer
          {...props}
          question={question.answer}
          prompt={undefined}
          media={undefined}
        />
      </AudioWrapper>
    )
  }
  if (question.answerType === 'truefalse' && question.answer) {
    return (
      <AudioWrapper {...props}>
        <TrueFalsePlayer
          {...props}
          question={question.answer}
          prompt={undefined}
          media={undefined}
        />
      </AudioWrapper>
    )
  }
  return <AudioWrapper {...props}><p className="text-xs">Loại câu trả lời chưa hỗ trợ</p></AudioWrapper>
}

function AudioWrapper({ question, children, userAnswer, onAnswer, showFeedback, isCorrect, index }) {
  return (
    <QuestionPlayerShell
      question={question}
      index={index}
      userAnswer={userAnswer}
      onAnswer={onAnswer}
      showFeedback={showFeedback}
      isCorrect={isCorrect}
    >
      {children}
    </QuestionPlayerShell>
  )
}
