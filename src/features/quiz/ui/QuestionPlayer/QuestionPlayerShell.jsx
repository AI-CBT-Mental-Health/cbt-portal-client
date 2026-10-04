/**
 * @file QuestionPlayerShell — shared wrapper cho 14 QuestionPlayer components.
 *
 * Hiển thị:
 * - Prompt (với media nếu có)
 * - Type-specific answer UI (children)
 * - Optional feedback (immediate mode)
 */

import { CheckCircle2, XCircle } from 'lucide-react'

import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {object} props.question
 * @param {number} props.index
 * @param {*} props.userAnswer
 * @param {function} props.onAnswer
 * @param {boolean} [props.showFeedback]
 * @param {boolean} [props.isCorrect]
 * @param {React.ReactNode} [props.children] - type-specific answer UI
 */
export function QuestionPlayerShell({ question, index, userAnswer, onAnswer, showFeedback, isCorrect, children }) {
  return (
    <div className="space-y-3">
      {/* Media */}
      {question.media?.image && (
        <img
          src={question.media.image}
          alt="question media"
          className="max-h-64 max-w-full rounded-md border object-contain"
        />
      )}
      {question.media?.audio && (
        // eslint-disable-next-line jsx-a11y/media-has-caption -- audio mô tả tình huống CBT, không phải lời thoại người nên không có track phụ đề.
        <audio controls className="h-10 w-full">
          <source src={question.media.audio} />
        </audio>
      )}
      {question.media?.video && (
        // eslint-disable-next-line jsx-a11y/media-has-caption -- xem giải thích ở trên: video mô tả tình huống, không có lời thoại.
        <video controls className="max-h-64 max-w-full rounded-md border">
          <source src={question.media.video} />
        </video>
      )}

      {/* Prompt */}
      <div className="flex items-start gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-eduwell text-sm font-bold text-white">
          {index + 1}
        </span>
        <p className="flex-1 text-base font-semibold leading-relaxed">{question.prompt}</p>
        {showFeedback && isCorrect !== undefined && (
          <span
            className={cn(
              'flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold',
              isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700',
            )}
          >
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-3 w-3" /> Đúng
              </>
            ) : (
              <>
                <XCircle className="h-3 w-3" /> Sai
              </>
            )}
          </span>
        )}
      </div>

      {/* Type-specific player UI (rendered via children) */}
      {children}
    </div>
  )
}
