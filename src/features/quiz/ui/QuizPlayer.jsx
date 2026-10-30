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

import { Button, Card, CardContent } from '@/components/ui'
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
  const isAnswered = (qId) => answers[qId] !== undefined && answers[qId] !== null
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
      {/* Mobile + tablet: timer (chỉ khi có timeLimitSec) */}
      {timerEnabled && (
        <div className="cbt-surface flex flex-col items-center gap-2 py-4 lg:hidden">
          <CircularTimer
            progress={totalTime > 0 ? ((totalTime - timer) / totalTime) * 100 : 0}
            timeLeft={timer}
            content={`${String(currentIdx + 1).padStart(2, '0')}/${String(quiz.questions.length).padStart(2, '0')}`}
          />
          <p className="text-xs font-medium text-slate-600">Thời gian còn lại</p>
        </div>
      )}

      {/* Segmented progress: pill per question on mobile (tap to jump), bar on desktop */}
      <nav aria-label="Điều hướng câu hỏi" className="space-y-2">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 className="text-sm font-semibold text-slate-900 lg:hidden">{quiz.title}</h2>
          <p className="ml-auto text-xs tabular-nums text-slate-600">
            Câu {currentIdx + 1}/{quiz.questions.length} · {answeredCount} đã trả lời
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 lg:hidden">
          {quiz.questions.map((q, idx) => {
            const isActive = idx === currentIdx
            const answered = isAnswered(q.id)
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => goToQuestion(idx)}
                aria-label={`Câu ${idx + 1}${answered ? ' đã trả lời' : ''}`}
                aria-current={isActive ? 'true' : undefined}
                className={cn(
                  'flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums transition-colors duration-100 active:scale-95',
                  isActive
                    ? 'bg-brand-600 text-white'
                    : answered
                      ? 'bg-brand-50 text-brand-700'
                      : 'bg-slate-100 text-slate-600',
                )}
              >
                {idx + 1}
              </button>
            )
          })}
        </div>
        <div
          className="hidden gap-1 lg:flex"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={quiz.questions.length}
          aria-valuenow={answeredCount}
          aria-label="Tiến độ trả lời"
        >
          {quiz.questions.map((q) => (
            <span
              key={q.id}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors duration-200',
                isAnswered(q.id) ? 'bg-brand-600' : 'bg-slate-200',
              )}
            />
          ))}
        </div>
      </nav>

      {/* Current question: the protagonist */}
      <section className="cbt-surface p-5 lg:p-8" aria-live="polite">
        {Player ? (
          <Player
            question={currentQ}
            index={currentIdx}
            userAnswer={answers[currentQ.id]}
            onAnswer={updateAnswer}
            showFeedback={quiz.showFeedback === 'immediate'}
          />
        ) : (
          <p className="text-sm text-slate-600">Loại câu hỏi chưa được hỗ trợ: {currentQ.type}</p>
        )}
      </section>

      {/* Navigation */}
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          onClick={() => goToQuestion(currentIdx - 1)}
          disabled={currentIdx === 0}
        >
          <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" /> Trước
        </Button>
        {currentIdx < quiz.questions.length - 1 ? (
          <Button variant="brand" onClick={() => goToQuestion(currentIdx + 1)}>
            Sau <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        ) : (
          <Button variant="brand" onClick={handleSubmit} data-testid="submit-quiz-btn">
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

      <div className="space-y-4 px-4 py-6 lg:px-8">{activeContent}</div>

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
