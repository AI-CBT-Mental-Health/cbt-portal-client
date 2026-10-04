/**
 * @file CircularTimer — hiển thị thời gian còn lại dạng vòng tròn.
 *
 * Mirror react-tailwind-quiz-app/components/ui/circular-progress.tsx nhưng:
 * - Brand colors (thay orange theme gradient)
 * - Kích thước responsive
 * - JSDoc + clean Vietnamese UX
 *
 * Props:
 * - progress: 0-100 (% time consumed)
 * - timeLeft: seconds
 * - content: optional small text dưới timer (vd: "01/04")
 */
import { cn } from '@/lib/utils'

/**
 * Format seconds → MM:SS (vd: 125 → "02:05").
 *
 * @param {number} time
 * @returns {string}
 */
function formatTime(time) {
  const safe = Math.max(0, Math.floor(time))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
}

/**
 * @param {object} props
 * @param {number} props.progress - 0..100 (how much time has elapsed)
 * @param {number} props.timeLeft - seconds remaining
 * @param {string} [props.content] - small caption below time (e.g. "01/04")
 * @param {string} [props.className]
 */
export function CircularTimer({ progress, timeLeft, content, className }) {
  const clamped = Math.min(100, Math.max(0, progress))
  const isExpired = timeLeft <= 0

  return (
    <div
      className={cn(
        'relative mx-auto grid aspect-square w-32 place-content-center rounded-full lg:w-40',
        className,
      )}
      style={{
        background: `conic-gradient(#ECECEC ${clamped}%, var(--color-brand-500) 0)`,
      }}
      role="timer"
      aria-live="polite"
      aria-label={`Thời gian còn lại: ${formatTime(timeLeft)}`}
    >
      <div className="flex aspect-square w-[88%] flex-col items-center justify-center rounded-full bg-white shadow-inner">
        <span
          className={cn(
            'font-mono text-2xl font-bold tabular-nums lg:text-3xl',
            isExpired ? 'text-red-500' : 'text-[var(--color-text)]',
          )}
          data-testid="circular-timer-time"
        >
          {formatTime(timeLeft)}
        </span>
        {content && (
          <span className="mt-0.5 text-[10px] uppercase tracking-wider text-[var(--color-muted)] lg:text-xs">
            {content}
          </span>
        )}
      </div>
    </div>
  )
}