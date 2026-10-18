/**
 * @file QuizPlayer.jsx — UI cho client (bệnh nhân) chơi quiz.
 *
 * Layout (UI/UX migrated từ react-tailwind-quiz-app template):
 * - Desktop: <QuizSidebar /> (sticky left, 300px, lg+)
 *   - Brand mini-logo + quiz title
 *   - <CircularTimer /> hoặc progress card (khi không có timer)
 *   - Vertical ordered question list
 * - Mobile + tablet: hero card + timer/progress card + question-jump strip
 *   - Quiz title + progress badge
 *   - CircularTimer (nếu có) hoặc progress card (nếu không có timer)
 *   - Compact horizontal question-jump strip (grid 1-2 chữ số)
 *
 * Submit flow:
 * - Click "Nộp bài" → Done modal → "Xem kết quả" → gửi answers lên BE
 * - Timer = 0 → Timeout modal → gửi answers lên BE
 *
 * Tính năng:
 * - 14 question types (mcq/multi/matching/ordering/...)
 * - Progress tracking
 * - Optional timer
 * - Submit → BE chấm điểm (`POST /quizzes/submit`) → render QuizResults
 *
 * VÌ SAO KHÔNG CHẤM Ở CLIENT: đáp án không được gửi xuống trình duyệt nữa
 * (xem `GET /quizzes/:id` của BE — đáp án bị xoá khỏi payload trước khi trả).
 * Chấm ở client đồng nghĩa bệnh nhân mở DevTools là biết đáp án, nên điểm số
 * không còn ý nghĩa lâm sàng.
 */
import { ChevronLeft, ChevronRight, Loader2, Send, Timer as TimerIcon } from 'lucide-react'
import { useState } from 'react'


import { CircularTimer } from './CircularTimer'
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
import { QuizModal } from './QuizModal'
import { QuizResults } from './QuizResults'
import { QuizSidebar } from './QuizSidebar'

import { Badge, Button, Card, CardContent } from '@/components/ui'
import { useQuizTimer } from '@/features/quiz/domain/useQuizTimer'
import { cn } from '@/lib/utils'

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
 * @param {function} [props.onComplete] - (answers, done) => void.
 *   `answers` là map `{ [questionId]: userAnswer }` để trang cha gửi lên BE.
 *   `done(result)` được gọi khi BE trả kết quả — nếu không có `onComplete`
 *   hoặc BE lỗi thì trang cha tự hiện kết quả/thông báo.
 * @param {object} [props.result] - kết quả BE đã trả, dùng để chuyển sang màn hình điểm
 */
export function QuizPlayer({ quiz, onComplete, result: serverResult }) {
  const [answers, setAnswers] = useState({})
  const [currentIdx, setCurrentIdx] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [isGrading, setIsGrading] = useState(false)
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
  // Template: sidebar luôn hiển thị trên desktop, dù có timer hay không.
  // Mobile: hiển thị compact "question nav + timer card" ở dưới hero.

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
    setSubmitted(true)
    setIsGrading(true)
    setShowDoneModal(false)
    setShowTimeoutModal(false)
    // Trả về map trả lời; điểm do BE quyết định nên không có `result` tức thì.
    onComplete?.(answers)
  }

  const goToQuestion = (idx) => {
    if (idx >= 0 && idx < quiz.questions.length) setCurrentIdx(idx)
  }

  if (submitted && serverResult) {
    return <QuizResults result={serverResult} quiz={quiz} answers={answers} />
  }

  // Đã bấm nộp nhưng BE chưa trả kết quả → chặn màn hình làm bài lại và báo
  // đang chấm, tránh bệnh nhân sửa đáp án rồi nộp lần 2.
  if (submitted) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
          <h3 className="text-lg font-bold">Đang chấm bài...</h3>
          <p className="text-sm text-[var(--color-muted)]">
            {isGrading
              ? 'Kết quả sẽ hiện ngay sau khi hệ thống xử lý xong.'
              : 'Bài đã nộp. Nếu lâu hơn vài giây vẫn chưa thấy kết quả, hãy tải lại trang.'}
          </p>
        </CardContent>
      </Card>
    )
  }

  const activeContent = (
    <>
      {/* Mobile + tablet-only: timer card (chỉ khi có timeLimitSec) */}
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

      {/* Mobile + tablet: progress card khi KHÔNG có timer */}
      {!timerEnabled && (
        <Card className="lg:hidden">
          <CardContent className="flex items-center justify-between py-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                Tiến độ
              </p>
              <p className="font-mono text-xl font-bold tabular-nums text-brand-700">
                {String(currentIdx + 1).padStart(2, '0')}/{String(quiz.questions.length).padStart(2, '0')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                Đã trả lời
              </p>
              <p className="font-mono text-xl font-bold tabular-nums text-emerald-600">
                {answeredCount}/{quiz.questions.length}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Mobile + tablet: compact question-jump strip (grid buttons) */}
      <div className="lg:hidden">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
            Câu:
          </span>
          <div className="flex flex-wrap gap-1">
            {quiz.questions.map((q, idx) => {
              const isActive = idx === currentIdx
              const answered = isAnswered(q.id)
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToQuestion(idx)}
                  aria-current={isActive ? 'true' : undefined}
                  className={cn(
                    'flex h-8 min-w-[2rem] shrink-0 items-center justify-center rounded-md px-2 text-xs font-bold transition',
                    isActive
                      ? 'bg-brand-500 text-white shadow-glow-brand'
                      : answered
                        ? 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-500'
                        : 'bg-[var(--color-surface-2)] text-[var(--color-muted)] hover:bg-brand-50',
                  )}
                >
                  {idx + 1}
                </button>
              )
            })}
          </div>
        </div>
      </div>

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
      {/* Desktop sidebar — luôn hiển thị, có timer card nếu timeLimitSec */}
      <QuizSidebar
        questions={quiz.questions}
        activeIdx={currentIdx}
        timer={timer}
        totalTime={totalTime}
        quizTitle={quiz.title}
        onSelectQuestion={goToQuestion}
        isAnswered={isAnswered}
      />

      <div className="space-y-4 px-4 py-6 lg:px-8">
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