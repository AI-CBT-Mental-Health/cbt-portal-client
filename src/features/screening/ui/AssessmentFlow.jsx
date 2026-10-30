import { Check } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

/** Selection stays visible this long before the next question slides in. */
const ADVANCE_DELAY_MS = 200

function SupportNote() {
  return (
    <p className="mt-4 rounded-2xl bg-rose-50 p-4 text-sm leading-snug text-rose-900" role="note">
      Bạn không đơn độc, và cảm giác này có thể được giúp đỡ.{' '}
      <Link
        to="/client/crisis-support"
        className="font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
      >
        Xem các cách nhận hỗ trợ ngay
      </Link>
    </p>
  )
}

function ProgressSegments({ total, current }) {
  return (
    <div
      className="flex gap-1"
      role="progressbar"
      aria-label="Tiến độ làm bài"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={Math.min(current, total)}
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={cn(
            'h-1 flex-1 rounded-full transition-colors duration-300',
            index < current ? 'bg-brand-600' : 'bg-slate-900/10',
          )}
        />
      ))}
    </div>
  )
}

function OptionRow({ option, selected, onSelect }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => onSelect(option.value)}
      className={cn(
        'flex min-h-14 w-full items-center justify-between gap-4 px-5 text-left text-[17px] transition-[background-color,transform] duration-100 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600',
        selected
          ? 'bg-brand-50 font-semibold text-brand-800'
          : 'text-slate-900 hover:bg-slate-900/[0.03] active:bg-slate-900/[0.06]',
      )}
    >
      {option.label}
      <span
        aria-hidden="true"
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-200 ease-[var(--ease-spring)]',
          selected
            ? 'scale-100 bg-brand-600 text-white'
            : 'scale-90 ring-1 ring-inset ring-slate-300',
        )}
      >
        {selected ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
      </span>
    </button>
  )
}

/**
 * One question per screen, like the iOS Health questionnaires. Selecting an
 * answer moves on by itself; Back keeps every answer. Forward slides in from
 * the right and Back from the left so the path always reads the same way.
 *
 * @param {object} props
 * @param {object} props.scale - entry from `SCALES`
 * @param {(answers: Record<string, number>) => Promise<void> | void} props.onSubmit
 * @param {() => void} props.onClose
 * @param {boolean} props.isPending
 */
export function AssessmentFlow({ scale, onSubmit, onClose, isPending }) {
  const [answers, setAnswers] = useState({})
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState('next')
  const headingRef = useRef(null)
  const timerRef = useRef(null)

  const total = scale.questions.length
  const reviewing = step >= total
  const question = reviewing ? null : scale.questions[step]
  const answered = question ? answers[question.id] !== undefined : true
  const showSupport = Boolean(
    question && question.id === scale.supportQuestionId && answers[question.id] >= 1,
  )

  useEffect(() => {
    headingRef.current?.focus()
  }, [step])

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const goTo = (target) => {
    clearTimeout(timerRef.current)
    setDirection(target > step ? 'next' : 'back')
    setStep(target)
  }

  const select = (value) => {
    setAnswers((prev) => ({ ...prev, [question.id]: value }))
    clearTimeout(timerRef.current)
    const isSupportAnswer = question.id === scale.supportQuestionId && value >= 1
    // Stay on this question when it shows the support note, so it is read.
    if (!isSupportAnswer) {
      timerRef.current = setTimeout(() => goTo(step + 1), ADVANCE_DELAY_MS)
    }
  }

  return (
    <div className="cbt-surface overflow-hidden p-5 sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <Button variant="ghost" size="sm" className="-ml-3" onClick={onClose}>
          Để sau
        </Button>
        <p className="text-sm font-medium tabular-nums text-slate-500" aria-live="polite">
          {reviewing ? 'Hoàn tất' : `Câu ${step + 1} / ${total}`}
        </p>
      </div>

      <div className="mt-3">
        <ProgressSegments total={total} current={reviewing ? total : step} />
      </div>

      <div key={step} className={direction === 'next' ? 'ed-step-next' : 'ed-step-back'}>
        {reviewing ? (
          <>
            <h3
              ref={headingRef}
              tabIndex={-1}
              className="mt-8 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.025em] text-slate-900 focus:outline-none"
            >
              Sẵn sàng lưu kết quả {scale.label}
            </h3>
            <p className="mt-3 max-w-xl text-pretty text-[17px] leading-snug text-slate-600">
              Bạn đã trả lời đủ {total} câu. Điểm được tính tự động và lưu vào hồ sơ. Tham vấn viên
              sẽ thấy kết quả này ở lần đánh giá tiếp theo.
            </p>
            <p className="mt-3 max-w-xl text-pretty text-sm leading-snug text-slate-500">
              Đây là công cụ sàng lọc, không thay thế chẩn đoán của chuyên gia.
            </p>
          </>
        ) : (
          <div role="radiogroup" aria-labelledby={`${scale.key}-question-${question.id}`}>
            <h3
              ref={headingRef}
              tabIndex={-1}
              id={`${scale.key}-question-${question.id}`}
              className="mt-8 text-balance text-2xl font-bold leading-[1.15] tracking-[-0.02em] text-slate-900 focus:outline-none sm:text-3xl"
            >
              {question.text}
            </h3>
            <p className="mt-2 text-[15px] text-slate-500">
              Trong 2 tuần qua, điều này xảy ra với bạn thường xuyên đến mức nào?
            </p>
            <div className="mt-6 divide-y divide-slate-900/[0.06] overflow-hidden rounded-2xl bg-slate-900/[0.035]">
              {scale.options.map((option) => (
                <OptionRow
                  key={option.value}
                  option={option}
                  selected={answers[question.id] === option.value}
                  onSelect={select}
                />
              ))}
            </div>
            {showSupport ? <SupportNote /> : null}
          </div>
        )}
      </div>

      <div className="mt-8 flex items-center justify-between gap-3">
        <Button variant="ghost" disabled={step === 0 || isPending} onClick={() => goTo(step - 1)}>
          Quay lại
        </Button>
        {reviewing ? (
          <Button variant="brand" size="lg" disabled={isPending} onClick={() => onSubmit(answers)}>
            {isPending ? 'Đang lưu…' : `Lưu kết quả ${scale.label}`}
          </Button>
        ) : (
          <Button variant="brand" size="lg" disabled={!answered} onClick={() => goTo(step + 1)}>
            {step === total - 1 ? 'Xem lại' : 'Tiếp tục'}
          </Button>
        )}
      </div>
    </div>
  )
}
