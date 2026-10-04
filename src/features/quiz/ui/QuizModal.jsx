/**
 * @file QuizModal — generic centered modal cho QuizPlayer.
 *
 * Mirror react-tailwind-quiz-app/components/ui/modal-wrapper.tsx:
 * - Backdrop + centered card
 * - Icon trong colored circle, title, subtitle, action button
 * - Lock body scroll khi mở
 *
 * Variants:
 * - 'success': brand gradient icon
 * - 'warning': amber gradient (timer expired)
 * - 'danger': red gradient (error)
 */
import { useEffect } from 'react'

import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

const VARIANT_BG = {
  success: 'bg-eduwell shadow-glow-brand',
  warning: 'bg-gradient-to-br from-amber-400 to-orange-500',
  danger: 'bg-gradient-to-br from-red-400 to-red-600',
}

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {string} props.title
 * @param {string} props.subtitle
 * @param {string} props.buttonTitle
 * @param {() => void} props.onClick
 * @param {React.ReactNode} props.icon
 * @param {'success'|'warning'|'danger'} [props.variant='success']
 */
export function QuizModal({
  open,
  title,
  subtitle,
  buttonTitle,
  onClick,
  icon,
  variant = 'success',
}) {
  useEffect(() => {
    if (!open) return
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = original
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-modal-title"
    >
      <div className="flex w-full max-w-[480px] flex-col items-center rounded-[var(--radius-card)] bg-white px-6 py-10 shadow-2xl">
        <div
          className={cn(
            'flex h-16 w-16 items-center justify-center rounded-full text-white',
            VARIANT_BG[variant],
          )}
        >
          {icon}
        </div>
        <h2
          id="quiz-modal-title"
          className="mt-4 text-center text-2xl font-bold text-[var(--color-text)]"
        >
          {title}
        </h2>
        <p className="mt-3 text-center text-base text-[var(--color-muted)]">
          {subtitle}
        </p>
        <Button variant="brand" size="lg" onClick={onClick} className="mt-6">
          {buttonTitle}
        </Button>
      </div>
    </div>
  )
}