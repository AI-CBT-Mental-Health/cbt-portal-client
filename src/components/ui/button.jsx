import { forwardRef } from 'react'
import { cva } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Button primitive — shadcn-style API với brand variants.
 * - `default`: brand-600 solid + hover lift
 * - `brand`: brand gradient + glow
 * - `pill`: rounded-full + gradient (573 signature)
 * - `outline`: border brand
 * - `ghost`, `link`, `destructive`, `secondary`: standard
 *
 * @example
 *   <Button variant="brand" size="lg">Đăng nhập</Button>
 *   <Button variant="pill">Bắt đầu ngay</Button>
 */
const buttonVariants = cva(
  cn(
    'inline-flex items-center justify-center gap-2 font-medium',
    'rounded-md whitespace-nowrap select-none',
    'transition-all duration-200 ease-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
    '[&_svg]:size-4 [&_svg]:shrink-0',
  ),
  {
    variants: {
      variant: {
        default:
          'bg-brand-600 text-white shadow-sm hover:bg-brand-700 hover:-translate-y-0.5 hover:shadow-md',
        brand:
          'bg-eduwell text-white shadow-glow-brand hover:brightness-105 hover:-translate-y-0.5 hover:shadow-glow-brand-hover',
        pill:
          'rounded-full px-8 py-3 bg-eduwell text-white shadow-glow-brand hover:-translate-y-0.5 hover:shadow-glow-brand-hover font-semibold',
        destructive:
          'bg-red-600 text-white shadow-sm hover:bg-red-700 hover:-translate-y-0.5',
        outline:
          'border border-brand-300 bg-transparent text-brand-700 hover:bg-brand-50 hover:border-brand-500',
        secondary:
          'bg-surface-2 text-text hover:bg-border',
        ghost:
          'bg-transparent text-text hover:bg-surface-2',
        link:
          'bg-transparent text-brand-600 underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2 text-sm',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-12 px-6 text-base',
        xl: 'h-14 px-8 text-lg',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export const Button = forwardRef(function Button(
  { className, variant, size, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
})

export { buttonVariants }
