import { cva } from 'class-variance-authority'
import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * Card primitive — shadcn-style với design system variants.
 * - `default`: white surface + border + shadow
 * - `glass`: backdrop-blur + translucent (607 pattern)
 * - `gradient-border`: top border brand gradient (573 testimonial)
 * - `stat`: stat card layout
 * - `interactive`: prop bật hover lift
 */
const cardVariants = cva(
  'rounded-[var(--radius-card)] text-[var(--color-text)] transition-all duration-300 ease-out',
  {
    variants: {
      variant: {
        default:
          'border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]',
        glass:
          'border border-white/20 bg-white/70 backdrop-blur-xl shadow-[var(--shadow-glass)] dark:bg-white/5 dark:border-white/10',
        'gradient-border':
          'border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]',
        stat:
          'border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] p-6',
      },
      interactive: {
        true: 'cursor-pointer hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)] hover:border-brand-soft',
        false: '',
      },
    },
    defaultVariants: { variant: 'default', interactive: false },
  },
)

export const Card = forwardRef(function Card(
  { className, variant, interactive = false, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(cardVariants({ variant, interactive }), className)}
      {...props}
    />
  )
})

export function CardHeader({ className, ...props }) {
  return <div className={cn('flex flex-col space-y-1.5 p-6', className)} {...props} />
}

export function CardTitle({ className, ...props }) {
  return (
    /* eslint-disable-next-line jsx-a11y/heading-has-content -- primitive dùng chung: nội dung heading đến từ props.children của phía gọi nên rule không thấy text tĩnh. */
    <h3
      className={cn(
        'text-lg font-semibold leading-none tracking-tight',
        className,
      )}
      {...props}
    />
  )
}

export function CardDescription({ className, ...props }) {
  return (
    <p className={cn('text-sm text-[var(--color-muted)]', className)} {...props} />
  )
}

export function CardContent({ className, ...props }) {
  return <div className={cn('p-6 pt-0', className)} {...props} />
}

export function CardFooter({ className, ...props }) {
  return (
    <div className={cn('flex items-center p-6 pt-0', className)} {...props} />
  )
}
