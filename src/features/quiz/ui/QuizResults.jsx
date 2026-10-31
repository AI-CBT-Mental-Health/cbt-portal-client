/**
 * @file QuizResults.jsx — hiển thị kết quả sau khi nộp bài.
 *
 * - Score tổng + % + passed/failed
 * - Per-question feedback (nếu showFeedback == after-submit)
 * - Có thể review lại đáp án
 *
 * Dữ liệu do BE chấm và trả về (`POST /quizzes/submit`). Khi quiz đặt
 * `showFeedback='never'`, BE cố tình bỏ `userAnswer`/`correctAnswer` khỏi
 * `perQuestion` — vì vậy phần review dưới đây phải chịu được thiếu 2 field
 * đó thay vì giả định luôn có.
 */

import { CheckCircle2, ChevronDown, ChevronUp, RefreshCcw, XCircle } from 'lucide-react'
import { useState } from 'react'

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

import { Badge, Button, Card, CardContent } from '@/components/ui'
import { TYPE_LABELS } from '@/features/quiz/domain/quizSchema'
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

export function QuizResults({ result, quiz, answers, onRetake }) {
  const [expandedIdx, setExpandedIdx] = useState(null)

  const perQuestion = result.perQuestion || []
  const correctCount = perQuestion.filter((q) => q.isCorrect).length
  // BE cắt bớt `perQuestion` khi `showFeedback='never'` — hiện banner thay vì
  // vẽ ra danh sách rỗng khiến người dùng tưởng bài không có câu nào.
  const hasDetail = perQuestion.length > 0
  const feedback =
    result.percent >= 90
      ? '🎉 Xuất sắc! Bạn đã nắm vững các khái niệm CBT.'
      : result.percent >= 70
        ? '👏 Làm tốt! Một vài chỗ cần ôn lại.'
        : result.percent >= 50
          ? '📚 Đạt yêu cầu cơ bản. Hãy xem lại handouts liên quan.'
          : '💡 Cần ôn tập thêm. Hãy thảo luận với tham vấn viên.'

  return (
    <div className="space-y-4">
      {/* Score card */}
      <Card
        className={cn(
          'overflow-hidden border-l-4',
          result.passed ? 'border-l-emerald-500' : 'border-l-red-500',
        )}
      >
        <CardContent className="space-y-3 p-6 text-center">
          {result.passed ? (
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          ) : (
            <XCircle className="mx-auto h-12 w-12 text-red-500" />
          )}
          <h2 className="text-2xl font-bold">
            {result.score}/{result.total} điểm · {result.percent}%
          </h2>
          <p className="text-sm text-[var(--color-muted)]">{feedback}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Badge variant={result.passed ? 'success' : 'danger'}>
              {result.passed
                ? `✓ Đạt (≥ ${quiz.passingScore}%)`
                : `✗ Chưa đạt (< ${quiz.passingScore}%)`}
            </Badge>
            <Badge variant="info">
              {correctCount}/{quiz.questions.length} câu đúng
            </Badge>
          </div>
          {onRetake && (
            <Button variant="outline" onClick={onRetake}>
              <RefreshCcw className="mr-1.5 h-4 w-4" />
              Làm lại
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Per-question feedback */}
      {hasDetail && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold">Chi tiết từng câu</h3>
          {perQuestion.map((pq, i) => {
            const question = quiz.questions[i]
            if (!question) return null
            const isExpanded = expandedIdx === i
            const Player = PLAYERS[question.type]
            return (
              <Card key={pq.id} className="overflow-hidden">
                <Button
                  variant="ghost"
                  onClick={() => setExpandedIdx(isExpanded ? null : i)}
                  aria-expanded={isExpanded}
                  className="h-auto w-full justify-start gap-2 rounded-none p-3 text-left font-normal active:scale-100"
                >
                  {pq.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-red-500" />
                  )}
                  <span className="text-xs text-[var(--color-muted)]">
                    {TYPE_LABELS[question.type]?.icon}
                  </span>
                  <span className="flex-1 truncate text-sm">{question.prompt}</span>
                  <Badge variant={pq.isCorrect ? 'success' : 'danger'} className="text-[11px]">
                    +{pq.earned}/{pq.points}
                  </Badge>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
                {isExpanded && Player && (
                  <CardContent className="border-t bg-brand-50/30 p-4">
                    <Player
                      question={question}
                      index={i}
                      userAnswer={pq.userAnswer ?? answers?.[question.id]}
                      onAnswer={() => {}}
                      showFeedback
                      isCorrect={pq.isCorrect}
                    />
                    {pq.explanation && (
                      <div className="mt-2 rounded-md border border-blue-200 bg-blue-50 p-2 text-xs text-blue-900">
                        <strong>Giải thích:</strong> {pq.explanation}
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {!hasDetail && (
        <Card>
          <CardContent className="p-4 text-sm text-[var(--color-muted)]">
            Bài này không hiển thị chi tiết từng câu — tham vấn viên sẽ trao đổi với bạn khi xem
            lại.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
