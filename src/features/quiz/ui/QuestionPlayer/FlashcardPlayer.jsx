/**
 * @file FlashcardPlayer — thẻ lật 3D 2 mặt cho câu "Học thuật ngữ".
 *
 * Trước đây thẻ chỉ swap text tại chỗ (`{flipped ? back : front}`) nên lật
 * tức thì, không có cảm giác "lật thẻ". Nay dựng đúng 3 lớp CSS 3D:
 *   .cbt-flip-card   → tạo perspective
 *   .cbt-flip-inner  → preserve-3d, transition transform khi đổi data-flipped
 *   .cbt-flip-face   → 2 mặt, backface-visibility ẩn mặt khi quay đi
 * Animation nằm ở index.css; `prefers-reduced-motion` đã được xử lý global.
 */

import { Brain, Check, RotateCw } from 'lucide-react'
import { useState } from 'react'

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'


export function FlashcardPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const [flipped, setFlipped] = useState(false)
  // `pop` chỉ đặt lại về false sau khi animation kết thúc để chạy lại được
  // mỗi lần người học bấm, thay vì chỉ nháy một lần.
  const [pop, setPop] = useState(false)
  const remembered = userAnswer === true
  const forgot = userAnswer === false

  /** Đánh dấu đã nhớ / chưa nhớ + kích hoạt hiệu ứng nảy. */
  const handleRecall = (value) => {
    onAnswer(value)
    setPop(false)
    // 1 frame trống để trình duyệt ghi nhận trạng thái đã reset, rồi mới bật lại.
    requestAnimationFrame(() => setPop(true))
  }

  const handleFlip = () => {
    setFlipped((prev) => !prev)
    setPop(false)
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
      <button
        type="button"
        onClick={handleFlip}
        aria-label={flipped ? 'Lật về mặt trước' : 'Lật sang mặt sau'}
        aria-pressed={flipped}
        className="cbt-flip-card block h-40 w-full"
      >
        {/* data-flipped điều khiển .cbt-flip-inner[data-flipped='true'] trong
            index.css. Phải set trực tiếp trên inner chứ không phải class động. */}
        <span
          className={cn('cbt-flip-inner', pop && 'cbt-card-pop')}
          data-flipped={flipped ? 'true' : 'false'}
        >
          {/* Mặt trước */}
          <span
            className={cn(
              'cbt-flip-face rounded-xl border-2 border-brand-300 p-4',
              'bg-gradient-to-br from-white to-brand-50',
            )}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
              <Brain className="h-3.5 w-3.5" />
              Thuật ngữ
            </span>
            <span className="text-lg font-semibold leading-snug">{question.front}</span>
            <span className="mt-auto flex items-center gap-1 text-xs text-[var(--color-muted)]">
              <RotateCw className="h-3 w-3" />
              Bấm để xem định nghĩa
            </span>
          </span>

          {/* Mặt sau — đã xoay sẵn 180° để khi thẻ lật thì đọc đúng chiều */}
          <span
            className={cn(
              'cbt-flip-face cbt-flip-back rounded-xl border-2 p-4',
              'border-brand-500 bg-gradient-to-br from-brand-50 to-white',
            )}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-700">
              <Brain className="h-3.5 w-3.5" />
              Định nghĩa
            </span>
            <span className="text-base font-medium leading-snug">{question.back}</span>
            <span className="mt-auto flex items-center gap-1 text-xs text-[var(--color-muted)]">
              <RotateCw className="h-3 w-3" />
              Bấm để lật lại
            </span>
          </span>
        </span>
      </button>

      {!showFeedback && (
        <div className="flex gap-2">
          <Button
            variant="outline"
            className={cn('flex-1 transition-transform', forgot && 'scale-[1.02] font-bold')}
            onClick={() => handleRecall(false)}
          >
            Chưa thuộc
          </Button>
          <Button
            variant="brand"
            className={cn(
              'flex-1 transition-transform',
              remembered && 'scale-[1.02] font-bold',
            )}
            onClick={() => handleRecall(true)}
          >
            {remembered ? (
              <>
                <Check className="h-4 w-4" /> Đã thuộc
              </>
            ) : (
              'Đã thuộc'
            )}
          </Button>
        </div>
      )}
    </QuestionPlayerShell>
  )
}
