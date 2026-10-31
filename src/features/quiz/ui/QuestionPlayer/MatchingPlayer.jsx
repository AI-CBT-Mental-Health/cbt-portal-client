/**
 * @file MatchingPlayer — nối cặp vế trái ↔ vế phải.
 *
 * Flow: click 1 thẻ cột trái → di chuột ngắm đường nối → click 1 thẻ cột phải.
 *
 * UX (sau khi sửa "khó nhận biết đã nối cặp nào"):
 * 1. Mỗi cặp mang 1 MÀU riêng + SỐ THỨ TỰ. Thẻ trái "1" luôn nối tới thẻ
 *    phải cùng màu/cùng số → nhìn là biết cặp nào ứng với cặp nào, không cần nhớ.
 * 2. VẼ ĐƯỜNG NỐI THẬT bằng SVG từ mép phải thẻ trái tới mép trái thẻ phải.
 * 3. Khi đang chọn 1 thẻ trái, hiện đường nối đứt (dashed) chạy theo con trỏ
 *    để người dùng thấy trước mình đang nối tới đâu.
 * 4. Click vào 1 thẻ đã nối để BỎ nối cặp đó.
 *
 * BUG P0 đã sửa (giữ nguyên từ lần trước):
 * - `shuffleRight` phải bọc `useMemo` (trước đây shuffle mỗi render).
 * - Vế phải dùng `rightIdOf(pair)` sinh id riêng, đồng bộ với quizGrader.
 */

import { Check, Link2, RotateCcw, Unlink, X } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'

import { colorForPair } from './matchingColors'
import { MatchingConnector } from './MatchingConnector'
import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Button } from '@/components/ui/button'
import {
  countMatchingProgress,
  findLeftByRight,
  isPairCorrect,
  linkPair,
  rightIdOf,
  unlinkPair,
} from '@/features/quiz/domain/matchingAnswer'
import { cn } from '@/lib/utils'

export function MatchingPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const [selectedLeft, setSelectedLeft] = useState(null)
  const mapping = useMemo(() => userAnswer || {}, [userAnswer])
  const containerRef = useRef(null)
  const nodeRefs = useRef({})

  /**
   * Callback ref DUY NHẤT cho mọi thẻ — không tạo closure mới mỗi render.
   *
   * BUG ĐÃ SỬA (3 lần, mỗi bản sửa lại sinh lỗi tệ hơn):
   * 1. Bản gốc: `ref={setNode(`L:${pair.id}`)}` với `setNode` tạo HÀM MỚI mỗi
   *    render → React thấy ref đổi identity nên gọi callback cũ với `null` (xoá
   *    key) rồi gọi callback mới. Nếu `measure()` lọt vào đúng giữa 2 nhịp đó
   *    thì đo ra map rỗng → đường nối biến mất.
   * 2. Bản 2: cache setter trong `useRef` + ghi `.current` lúc render → React cấm
   *    (`react-hooks/refs`), vì render có thể bị bỏ dở.
   * 3. Bản 3: cache trong `useState(() => ({}))` → vẫn bị chặn
   *    (`react-hooks/immutability`) vì vẫn ghi biến trong lúc render.
   *
   * CÁCH ĐÚNG: gắn key vào DOM qua data attribute, dùng MỘT callback ref ổn
   * định đọc key từ chính element đó. React thấy `ref` không đổi identity nên
   * không bao giờ detach/attach lại, key lấy trực tiếp từ node nên luôn đúng.
   *
   * @param {HTMLElement|null} el
   */
  const attachNode = useCallback((el) => {
    if (!el) return
    const key = el.dataset.nodeKey
    if (key) nodeRefs.current[key] = el
  }, [])

  // Chỉ shuffle 1 lần khi question đổi (bug: trước đây shuffle mỗi render).
  const rightItems = useMemo(
    () => (question.shuffleRight ? shuffleArray(question.pairs) : question.pairs),
    [question.pairs, question.shuffleRight],
  )

  const progress = useMemo(
    () => countMatchingProgress(question.pairs, mapping),
    [question.pairs, mapping],
  )

  /**
   * Số thứ tự + màu cho 1 vế trái. Số dùng chung cho cả 2 vế của cùng 1 cặp
   * → người dùng nhìn số là biết cặp.
   * @param {string} leftId
   * @returns {{ number: number, color: {stroke:string,fill:string,text:string} }}
   */
  const identityOfLeft = useCallback(
    (leftId) => {
      const index = question.pairs.findIndex((p) => p.id === leftId)
      return { number: index + 1, color: colorForPair(index) }
    },
    [question.pairs],
  )

  /**
   * Danh sách đường nối cần vẽ.
   * - `linked`: cặp đã nối → vẽ đường đặc.
   * - `waiting`: thẻ trái đang được chọn → vẽ đường đứt tới con trỏ.
   */
  const links = useMemo(() => {
    const out = []
    for (const pair of question.pairs) {
      const colorIndex = question.pairs.indexOf(pair)
      const mappedRightId = mapping[pair.id]
      if (mappedRightId) {
        out.push({
          leftKey: `L:${pair.id}`,
          rightKey: `R:${mappedRightId}`,
          colorIndex,
          state: 'linked',
        })
      } else if (selectedLeft === pair.id) {
        out.push({ leftKey: `L:${pair.id}`, rightKey: null, colorIndex, state: 'waiting' })
      }
    }
    return out
  }, [question.pairs, mapping, selectedLeft])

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

  /** Bấm vào 1 cặp đã nối → bỏ nối cặp đó. */
  const handleUnlink = (pair) => {
    if (showFeedback) return
    if (!mapping[pair.id]) return
    onAnswer(unlinkPair(mapping, pair.id))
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
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="h-7 gap-1 px-2 text-[11px] font-normal text-[var(--color-muted)] hover:text-brand-600 [&_svg]:size-3"
            >
              <RotateCcw /> Làm lại
            </Button>
          )}
        </div>
      </div>

      {/* Wrapper `relative` làm mốc toạ độ cho các đường nối SVG. */}
      <div className="relative" ref={containerRef}>
        <MatchingConnector
          containerRef={containerRef}
          nodeRefsRef={nodeRefs}
          links={links}
          showPreview={Boolean(selectedLeft) && !showFeedback}
        />
        <div className="grid grid-cols-[1fr_88px_1fr] items-start">
          {/* Left column */}
          <div className="space-y-2">
            {question.pairs.map((pair) => {
              const linked = Boolean(mapping[pair.id])
              const correctPair = isPairCorrect(mapping, pair)
              const isSelected = selectedLeft === pair.id
              const { number, color } = identityOfLeft(pair.id)

              return (
                <Button
                  key={pair.id}
                  ref={attachNode}
                  data-node-key={`L:${pair.id}`}
                  variant="ghost"
                  aria-pressed={isSelected}
                  onClick={() => handleLeftClick(pair)}
                  disabled={showFeedback}
                  className={cn(
                    'group h-auto w-full justify-start gap-2 whitespace-normal rounded-lg border-2 p-2.5 text-sm font-normal hover:bg-transparent disabled:opacity-100',
                    // Cặp đã nối: tô đậm bằng màu riêng của cặp.
                    linked && !showFeedback && 'shadow-sm',
                    showFeedback && correctPair && 'border-emerald-500 bg-emerald-50',
                    showFeedback && linked && !correctPair && 'border-red-500 bg-red-50',
                    !showFeedback && linked && 'border-2',
                    !showFeedback &&
                      !linked &&
                      'border-[var(--color-border)] hover:border-brand-300',
                    isSelected && 'ring-2 ring-offset-1',
                    showFeedback && 'cursor-default',
                  )}
                  style={
                    linked || isSelected
                      ? {
                          borderColor: color.stroke,
                          backgroundColor: isSelected ? color.fill : color.fill,
                          '--tw-ring-color': color.stroke,
                        }
                      : undefined
                  }
                >
                  {/* Badge số thứ tự cặp — điểm nhận diện chính. */}
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{ backgroundColor: linked || isSelected ? color.stroke : '#c9cdd4' }}
                  >
                    {linked || isSelected ? number : '·'}
                  </span>
                  <span className="flex-1 text-left font-medium">{pair.left}</span>
                  {showFeedback &&
                    linked &&
                    (correctPair ? (
                      <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <X className="h-4 w-4 shrink-0 text-red-600" />
                    ))}
                  {!showFeedback && linked && (
                    <Unlink
                      className="h-3.5 w-3.5 shrink-0 opacity-0 transition group-hover:opacity-60"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleUnlink(pair)
                      }}
                    />
                  )}
                </Button>
              )
            })}
          </div>

          {/* Rỗng giữa 2 cột = khe để các đường nối chạy qua. */}
          <div aria-hidden="true" />

          {/* Right column */}
          <div className="space-y-2">
            {rightItems.map((pair) => {
              const myRightId = rightIdOf(pair)
              const matchedLeft = findLeftByRight(mapping, myRightId)
              const isLinked = Boolean(matchedLeft)
              const thisPair = question.pairs.find((p) => p.id === matchedLeft?.id)
              const correctRight = Boolean(thisPair) && rightIdOf(thisPair) === myRightId
              const canPick = !showFeedback && Boolean(selectedLeft)
              const { number, color } = identityOfLeft(thisPair?.id ?? pair.id)

              return (
                <Button
                  key={pair.id}
                  ref={attachNode}
                  data-node-key={`R:${myRightId}`}
                  variant="ghost"
                  onClick={() => handleRightClick(pair)}
                  disabled={!canPick}
                  className={cn(
                    'h-auto w-full justify-start gap-2 whitespace-normal rounded-lg border-2 p-2.5 text-sm font-normal hover:bg-transparent disabled:opacity-100',
                    showFeedback && isLinked && correctRight && 'border-emerald-500 bg-emerald-50',
                    showFeedback && isLinked && !correctRight && 'border-red-500 bg-red-50',
                    !showFeedback && isLinked && 'border-2 shadow-sm',
                    !showFeedback &&
                      !isLinked &&
                      'border-[var(--color-border)] hover:border-brand-300',
                    canPick && 'cursor-pointer hover:shadow-sm',
                    !canPick && !showFeedback && !isLinked && 'disabled:opacity-60',
                  )}
                  style={
                    isLinked && !showFeedback
                      ? { borderColor: color.stroke, backgroundColor: color.fill }
                      : undefined
                  }
                >
                  <span className="flex-1 text-left">{pair.right}</span>
                  {/* Badge số cặp — khớp với số ở cột trái. */}
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                    style={
                      isLinked
                        ? { backgroundColor: color.stroke, color: '#fff' }
                        : { backgroundColor: 'transparent', color: 'var(--color-muted)' }
                    }
                  >
                    {isLinked ? number : '·'}
                  </span>
                </Button>
              )
            })}
          </div>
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
