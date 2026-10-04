/**
 * @file QuizPlayer.jsx — UI cho client (bệnh nhân) chơi quiz.
 *
 * Layout (UI/UX migrated từ react-tailwind-quiz-app template):
 * - Left: <QuizSidebar /> (sticky, hidden mobile, show lg:flex)
 *   - Brand mini-logo + quiz title
 *   - <CircularTimer /> (replaces linear progress bar)
 *   - Vertical ordered question list (replaces question grid)
 * - Right: main area
 *   - Mobile: <CircularTimer /> + current question + navigation
 *   - Desktop: current question + navigation
 *
 * Submit flow:
 * - Click "Nộp bài" → Done modal → "Xem kết quả" → render QuizResults
 * - Timer = 0 → Timeout modal → "Xem kết quả" → render QuizResults
 *
 * Tính năng:
 * - 14 question types (mcq/multi/matching/ordering/...)
 * - Progress tracking
 * - Optional timer
 * - Submit → gọi gradeQuiz → render QuizResults
 */
import { useState } from 'react'
import { ChevronLeft, ChevronRight, Send, Timer as TimerIcon } from 'lucide-react'

import { Badge, Button, Card, CardContent } from '@/components/ui'
import { gradeQuiz } from '@/features/quiz/domain/quizGrader'
import { useQuizTimer } from '@/features/quiz/domain/useQuizTimer'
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
import { CircularTimer } from './CircularTimer'
import { QuizModal } from './QuizModal'
import { QuizResults } from './QuizResults'
import { QuizSidebar } from './QuizSidebar'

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
 * @param {object} props.quiz - { id, title, questions, passingScore, showFeedback, timeLimitSec? }
 * @param {function} [props.onComplete] - (result) => void
 */
export function QuizPlayer({ quiz, onComplete }) {
  const [answers, setAnswers] = useState({})
  const [currentIdx, setCurrentIdx] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState(null)
  const [timer, setTimer] = useState(quiz.timeLimitSec || 0)
  const [showDoneModal, setShowDoneModal] = useState(false)
  const [showTimeoutModal, setShowTimeoutModal] = useState(false)

  const currentQ = quiz.questions[currentIdx]
  const Player = PLAYERS[currentQ.type]
  const answeredCount = quiz.questions.filter(
    (q) => answers[q.id] !== undefined && answers[q.id] !== null,
  ).length
  const isAnswered = (qId) =>
    answers[qId] !== undefined && answers[qId] !== null
  const totalTime = quiz.timeLimitSec || 0
  const timerEnabled = totalTime > 0

  // Drive timer hook
  useQuizTimer({
    initialTime: totalTime,
    active: timerEnabled && !submitted && !showDoneModal,
    onTick: setTimer,
    onExpire: () => {
      if (!submitted) setShowTimeoutModal(true)
    },
  })

  const updateAnswer = (val) => {
    setAnswers((a) => ({ ...a, [currentQ.id]: val }))
  }

  const handleSubmit = () => {
    setShowDoneModal(true)
  }

  const finalizeSubmission = () => {
    if (submitted) return
    const gradingResult = gradeQuiz(quiz.questions, answers, {
      passingScore: quiz.passingScore,
    })
    setResult(gradingResult)
    setSubmitted(true)
    setShowDoneModal(false)
    setShowTimeoutModal(false)
    onComplete?.(gradingResult)
  }

  const goToQuestion = (idx) => {
    if (idx >= 0 && idx < quiz.questions.length) setCurrentIdx(idx)
  }

  if (submitted && result) {
    return <QuizResults result={result} quiz={quiz} answers={answers} />
  }

  const activeContent = (
    <>
      {/* Mobile-only: circular timer card */}
      {timerEnabled && (
        <Card className="lg:hidden">
          <CardContent className="flex flex-col items-center gap-3 py-4">
            <CircularTimer
              progress={totalTime > 0 ? ((totalTime - timer) / totalTime) * 100 : 0}
              timeLeft={timer}
              content={`${String(currentIdx + 1).padStart(2, '0')}/${String(quiz.questions.length).padStart(2, '0')}`}
            />
            <p className="text-xs font-medium text-[var(--color-muted)]">
              Thời gian còn lại
            </p>
          </CardContent>
        </Card>
      )}

      {/* Header card: quiz title + progress badge */}
      <Card>
        <CardContent className="space-y-2 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold lg:hidden">{quiz.title}</span>
            <Badge variant="info">
              Câu {currentIdx + 1}/{quiz.questions.length}
            </Badge>
            <Badge variant="brand">
              {answeredCount}/{quiz.questions.length} đã trả lời
            </Badge>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-brand-100">
            <div
              className="h-full bg-brand-500 transition-all"
              style={{ width: `${(answeredCount / quiz.questions.length) * 100}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Current question */}
      <Card>
        <CardContent className="p-4 lg:p-6">
          {Player ? (
            <Player
              question={currentQ}
              index={currentIdx}
              userAnswer={answers[currentQ.id]}
              onAnswer={updateAnswer}
              showFeedback={quiz.showFeedback === 'immediate'}
            />
          ) : (
            <p className="text-sm text-[var(--color-muted)]">
              Loại câu hỏi chưa được hỗ trợ: {currentQ.type}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="outline"
          onClick={() => goToQuestion(currentIdx - 1)}
          disabled={currentIdx === 0}
        >
          <ChevronLeft className="mr-1 h-4 w-4" /> Trước
        </Button>
        <span className="text-xs text-[var(--color-muted)] lg:hidden">
          {currentIdx + 1} / {quiz.questions.length}
        </span>
        {currentIdx < quiz.questions.length - 1 ? (
          <Button variant="brand" onClick={() => goToQuestion(currentIdx + 1)}>
            Sau <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        ) : (
          <Button
            variant="brand"
            onClick={handleSubmit}
            data-testid="submit-quiz-btn"
          >
            <Send className="mr-1.5 h-4 w-4" /> Nộp bài
          </Button>
        )}
      </div>
    </>
  )

  return (
    <div className={cn('grid grid-cols-1 items-start lg:grid-cols-[300px_1fr]')}>
      {timerEnabled && (
        <QuizSidebar
          questions={quiz.questions}
          activeIdx={currentIdx}
          timer={timer}
          totalTime={totalTime}
          quizTitle={quiz.title}
          onSelectQuestion={goToQuestion}
          isAnswered={isAnswered}
        />
      )}

      <div className="space-y-4 px-4 py-6 lg:px-8">
        {!timerEnabled && (
          <Card className="hidden lg:block">
            <CardContent className="flex items-center justify-between p-3">
              <span className="text-sm font-bold">{quiz.title}</span>
              <Badge variant="info">
                Câu {currentIdx + 1}/{quiz.questions.length}
              </Badge>
            </CardContent>
          </Card>
        )}
        {activeContent}
      </div>

      {/* Done modal */}
      <QuizModal
        open={showDoneModal}
        variant="success"
        icon={<Send className="h-8 w-8" />}
        title="Hoàn thành!"
        subtitle={`Bạn đã trả lời ${answeredCount}/${quiz.questions.length} câu. Bấm "Xem kết quả" để nộp.`}
        buttonTitle="Xem kết quả"
        onClick={finalizeSubmission}
      />

      {/* Timeout modal */}
      <QuizModal
        open={showTimeoutModal && !showDoneModal}
        variant="warning"
        icon={<TimerIcon className="h-8 w-8" />}
        title="Hết giờ!"
        subtitle={`Đã hết thời gian. Hệ thống sẽ tự nộp bài với ${answeredCount} câu đã trả lời.`}
        buttonTitle="Xem kết quả"
        onClick={finalizeSubmission}
      />
    </div>
  )
}