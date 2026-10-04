/**
 * @file MatchingPlayer — nối cặp vế trái ↔ vế phải.
 *
 * Flow: click 1 thẻ cột trái → click 1 thẻ cột phải → tạo 1 đường nối.
 *
 * BUG ĐÃ SỬA (P0 — "không nối thành công được"):
 * 1. `shuffleRight` trước đây gọi `shuffleArray()` mỗi render → cột phải
 *    nhảy loạn mỗi lần click. Nay bọc trong `useMemo`.
 * 2. Player ghi `mapping[leftId] = rightPair.id` — vì schema dùng CHUNG id cho
 *    2 vế nên mapping luôn tự map và mọi nút cột phải đều sáng. Nay dùng
 *    `rightIdOf(pair)` sinh id riêng cho vế phải, đồng bộ với quizGrader.
 * 3. Cho phép bấm lại thẻ trái đã nối để nối sang cặp khác, và tự gỡ
 *    mapping cũ (mỗi vế phải chỉ thuộc về 1 vế trái).
 * 4. Hiển thị tiến độ + trạng thái đúng/sai rõ ràng khi showFeedback.
 */

import { useMemo, useState } from 'react'
import { Check, Link2, RotateCcw, X } from 'lucide-react'

import { cn } from '@/lib/utils'
import {
  countMatchingProgress,
  findLeftByRight,
  isPairCorrect,
  linkPair,
  rightIdOf,
} from '@/features/quiz/domain/matchingAnswer'

import { QuestionPlayerShell } from './QuestionPlayerShell'

export function MatchingPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const [selectedLeft, setSelectedLeft] = useState(null)
  const mapping = useMemo(() => userAnswer || {}, [userAnswer])

  // Chỉ shuffle 1 lần khi question đổi (bug: trước đây shuffle mỗi render).
  const rightItems = useMemo(
    () => (question.shuffleRight ? shuffleArray(question.pairs) : question.pairs),
    [question.pairs, question.shuffleRight],
  )

  const progress = useMemo(
    () => countMatchingProgress(question.pairs, mapping),
    [question.pairs, mapping],
  )

  const handleLeftClick = (pair) => {
    if (showFeedback) return
    // Bấm lại thẻ đang chọn → bỏ chọn.
    setSelectedLeft((prev) => (prev === pair.id ? null : pair.id))
  }

  const handleRightClick = (rightPair) => {
    if (showFeedback) return
    if (!selectedLeft) return
    // linkPair tự gỡ mapping cũ nếu vế phải này đang thuộc vế trái khác.
    onAnswer(linkPair(mapping, selectedLeft, rightIdOf(rightPair)))
    setSelectedLeft(null)
  }

  const handleReset = () => {
    if (showFeedback) return
    onAnswer({})
    setSelectedLeft(null)
  }

  return (
    <QuestionPlayerShell
      question={question}
      index={index}
      userAnswer={userAnswer}
      onAnswer={onAnswer}
      showFeedback={showFeedback}
      isCorrect={isCorrect}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[var(--color-muted)]">
          {selectedLeft
            ? 'Chọn 1 mục ở cột phải để nối'
            : 'Bấm 1 mục cột trái, rồi bấm mục tương ứng cột phải'}
        </p>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[11px] font-semibold',
              showFeedback
                ? isCorrect
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-red-100 text-red-700'
                : 'bg-brand-100 text-brand-700',
            )}
          >
            {showFeedback
              ? isCorrect
                ? 'Chính xác'
                : 'Chưa đúng hết'
              : `${progress.correct}/${progress.total} cặp`}
          </span>
          {!showFeedback && progress.correct > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-[11px] text-[var(--color-muted)] hover:text-brand-600"
            >
              <RotateCcw className="h-3 w-3" /> Làm lại
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Left column */}
        <div className="space-y-1.5">
          {question.pairs.map((pair) => {
            const mappedRightId = mapping[pair.id]
            const linked = Boolean(mappedRightId)
            const correctPair = isPairCorrect(mapping, pair)

            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => handleLeftClick(pair)}
                disabled={showFeedback}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md border-2 p-2 text-sm transition',
                  selectedLeft === pair.id && 'border-brand-500 bg-brand-50 ring-2 ring-brand-200',
                  showFeedback && correctPair && 'border-emerald-500 bg-emerald-50',
                  showFeedback && linked && !correctPair && 'border-red-500 bg-red-50',
                  !showFeedback && linked && 'border-brand-400 bg-brand-50',
                  !showFeedback && !linked && 'border-[var(--color-border)] hover:border-brand-300',
                  showFeedback && 'cursor-default',
                )}
              >
                <Link2 className="h-3 w-3 shrink-0" />
                <span className="flex-1 text-left">{pair.left}</span>
                {showFeedback && linked && (
                  correctPair ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <X className="h-3.5 w-3.5 shrink-0 text-red-600" />
                  )
                )}
              </button>
            )
          })}
        </div>

        {/* Right column */}
        <div className="space-y-1.5">
          {rightItems.map((pair) => {
            const myRightId = rightIdOf(pair)
            const matchedLeft = findLeftByRight(mapping, myRightId)
            const isLinked = Boolean(matchedLeft)
            const thisPair = question.pairs.find((p) => p.id === matchedLeft?.id)
            const correctRight = Boolean(thisPair) && rightIdOf(thisPair) === myRightId
            const canPick = !showFeedback && Boolean(selectedLeft)

            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => handleRightClick(pair)}
                disabled={!canPick}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md border-2 p-2 text-sm transition',
                  showFeedback && isLinked && correctRight && 'border-emerald-500 bg-emerald-50',
                  showFeedback && isLinked && !correctRight && 'border-red-500 bg-red-50',
                  !showFeedback && isLinked && 'border-brand-400 bg-brand-50',
                  !showFeedback && !isLinked && 'border-[var(--color-border)] hover:border-brand-300',
                  !canPick && !showFeedback && 'opacity-50',
                  canPick && 'cursor-pointer hover:border-brand-400',
                )}
              >
                <span className="flex-1 text-left">{pair.right}</span>
                {showFeedback && isLinked && (
                  correctRight ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <X className="h-3.5 w-3.5 shrink-0 text-red-600" />
                  )
                )}
              </button>
            )
          })}
        </div>
      </div>
    </QuestionPlayerShell>
  )
}

function shuffleArray(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
