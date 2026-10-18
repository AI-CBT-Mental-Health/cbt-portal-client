/**
 * @file VideoPromptPlayer — watch then answer.
 */

import { forwardRef, useEffect } from 'react'

import { McqPlayer } from './McqPlayer'
import { QuestionPlayerShell } from './QuestionPlayerShell'
import { TrueFalsePlayer } from './TrueFalsePlayer'

export function VideoPromptPlayer(props) {
  const { question } = props

  if (question.answerType === 'mcq' && question.answer) {
    return (
      <VideoWrapper {...props}>
        <McqPlayer {...props} question={question.answer} prompt={undefined} media={undefined} />
      </VideoWrapper>
    )
  }
  if (question.answerType === 'truefalse' && question.answer) {
    return (
      <VideoWrapper {...props}>
        <TrueFalsePlayer {...props} question={question.answer} prompt={undefined} media={undefined} />
      </VideoWrapper>
    )
  }
  return (
    <VideoWrapper {...props}>
      <p className="text-xs">Loại câu trả lời chưa hỗ trợ</p>
    </VideoWrapper>
  )
}

const VideoWrapper = forwardRef(function VideoWrapper(
  { question, children, userAnswer, onAnswer, showFeedback, isCorrect, index },
  ref,
) {
  useEffect(() => {
    if (ref?.current && question.pauseAtSec) {
      const v = ref.current
      const onTimeUpdate = () => {
        if (v.currentTime >= question.pauseAtSec && !v.paused) {
          v.pause()
        }
      }
      v.addEventListener('timeupdate', onTimeUpdate)
      return () => v.removeEventListener('timeupdate', onTimeUpdate)
    }
  }, [question.pauseAtSec, ref])

  return (
    <QuestionPlayerShell
      question={question}
      index={index}
      userAnswer={userAnswer}
      onAnswer={onAnswer}
      showFeedback={showFeedback}
      isCorrect={isCorrect}
    >
      {/* eslint-disable-next-line jsx-a11y/media-has-caption -- video mô tả tình
          huống CBT, không phải lời thoại nên không có track phụ đề. */}
      <video ref={ref} controls className="max-h-64 max-w-full rounded-md border">
        <source src={question.video} />
      </video>
      {children}
    </QuestionPlayerShell>
  )
})