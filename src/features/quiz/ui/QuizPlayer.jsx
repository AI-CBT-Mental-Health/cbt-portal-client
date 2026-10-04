/**
 * @file QuizPlayer.jsx — UI cho client (bệnh nhân) chơi quiz.
 *
 * Tính năng:
 * - Progress bar (câu hiện tại / tổng)
 * - Timer (optional)
 * - Question list with answer state
 * - Submit → gọi gradeQuiz → render QuizResults
 */

import { useState } from 'react'
import { ChevronLeft, ChevronRight, Clock, Send } from 'lucide-react'

import { Badge, Button, Card, CardContent } from '@/components/ui'
import { gradeQuiz } from '@/features/quiz/domain/quizGrader'
import { cn } from '@/lib/utils'

import {
  AudioPromptPlayer,
  FillBlankPlayer,
  FlashcardPlayer,
  HotspotPlayer,
  LikertPlayer,
  MatchingPlayer,
  McqPlayer,
  MemoryGamePlayer,
  MultiSelectPlayer,
  OrderingPlayer,
  TrueFalsePlayer,
  VideoPromptPlayer,
  WheelPlayer,
  WordBankPlayer,
} from './QuestionPlayer'
import { QuizResults } from './QuizResults'

const PLAYERS = {
  mcq: McqPlayer,
  multi: MultiSelectPlayer,
  truefalse: TrueFalsePlayer,
  matching: MatchingPlayer,
  fillblank: FillBlankPlayer,
  ordering: OrderingPlayer,
  wordbank: WordBankPlayer,
  flashcard: FlashcardPlayer,
  hotspot: HotspotPlayer,
  likert: LikertPlayer,
  audio: AudioPromptPlayer,
  video: VideoPromptPlayer,
  memory: MemoryGamePlayer,
  wheel: WheelPlayer,
}

/**
 * @param {object} props
 * @param {object} props.quiz - { id, title, questions, passingScore, showFeedback }
 * @param {function} props.onComplete - (result) => void
 */
export function QuizPlayer({ quiz, onComplete }) {
  const [answers, setAnswers] = useState({})
  const [currentIdx, setCurrentIdx] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState(null)

  const currentQ = quiz.questions[currentIdx]
  const Player = PLAYERS[currentQ.type]
  const answeredCount = Object.keys(answers).filter((k) => answers[k] !== undefined && answers[k] !== null).length
  const progress = (answeredCount / quiz.questions.length) * 100

  const updateAnswer = (val) => {
    setAnswers((a) => ({ ...a, [currentQ.id]: val }))
  }

  const handleSubmit = () => {
    const gradingResult = gradeQuiz(quiz.questions, answers, { passingScore: quiz.passingScore })
    setResult(gradingResult)
    setSubmitted(true)
    onComplete?.(gradingResult)
  }

  if (submitted && result) {
    return <QuizResultView quiz={quiz} result={result} answers={answers} />
  }

  return (
    <div className="space-y-4">
      {/* Progress bar */}
      <Card>
        <CardContent className="space-y-2 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold">{quiz.title}</span>
            <span className="text-xs text-[var(--color-muted)]">
              Câu {currentIdx + 1}/{quiz.questions.length}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-brand-100">
            <div
              className="h-full bg-brand-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
            <span>Đã trả lời: {answeredCount}/{quiz.questions.length}</span>
            {quiz.timeLimitSec && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {Math.floor(quiz.timeLimitSec / 60)}:{(quiz.timeLimitSec % 60).toString().padStart(2, '0')}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Current question */}
      <Card>
        <CardContent className="p-4">
          {Player && (
            <Player
              question={currentQ}
              index={currentIdx}
              userAnswer={answers[currentQ.id]}
              onAnswer={updateAnswer}
              showFeedback={quiz.showFeedback === 'immediate'}
            />
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="outline"
          onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
          disabled={currentIdx === 0}
        >
          <ChevronLeft className="mr-1 h-4 w-4" /> Trước
        </Button>

        {/* Question grid */}
        <div className="flex flex-wrap gap-1">
          {quiz.questions.map((q, i) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIdx(i)}
              className={cn(
                'h-8 w-8 rounded text-xs font-bold transition',
                i === currentIdx && 'bg-brand-500 text-white',
                i !== currentIdx && answers[q.id] !== undefined && answers[q.id] !== null && 'bg-emerald-500 text-white',
                i !== currentIdx && (answers[q.id] === undefined || answers[q.id] === null) && 'bg-[var(--color-surface)] border',
              )}
              aria-label={`Câu ${i + 1}`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        {currentIdx < quiz.questions.length - 1 ? (
          <Button variant="brand" onClick={() => setCurrentIdx(currentIdx + 1)}>
            Sau <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        ) : (
          <Button variant="brand" onClick={handleSubmit}>
            <Send className="mr-1.5 h-4 w-4" /> Nộp bài
          </Button>
        )}
      </div>
    </div>
  )
}

function QuizResultView({ quiz, result, answers }) {
  const Player = null // not used
  return (
    <QuizResults
      result={result}
      quiz={quiz}
      answers={answers}
    />
  )
}