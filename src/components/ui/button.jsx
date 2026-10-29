import { cva } from 'class-variance-authority'
import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * Button primitive — Apple-style.
 * - One filled accent (`default`/`brand`/`pill` share the same solid colour).
 * - Feedback is on PRESS (`active:scale-[0.97]`), never a hover lift.
 * - 12px continuous radius; `pill` is fully rounded.
 *
 * @example
 *   <Button variant="brand" size="lg">Đăng nhập</Button>
 *   <Button variant="pill">Bắt đầu ngay</Button>
 */
const buttonVariants = cva(
  cn(
    'inline-flex items-center justify-center gap-2 font-medium',
    'rounded-xl whitespace-nowrap select-none',
    'transition-[background-color,color,border-color,transform] duration-150 ease-out',
    'active:scale-[0.97]',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
    '[&_svg]:size-4 [&_svg]:shrink-0',
  ),
  {
    variants: {
      variant: {
        default: 'bg-brand-600 text-white hover:bg-brand-700',
        brand: 'bg-brand-600 text-white hover:bg-brand-700',
        pill: 'rounded-full px-8 py-3 bg-brand-600 text-white hover:bg-brand-700 font-semibold',
        destructive: 'bg-red-600 text-white hover:bg-red-700',
        outline:
          'border border-slate-300 bg-transparent text-brand-700 hover:bg-brand-50 hover:border-brand-500',
        secondary: 'bg-surface-2 text-text hover:bg-border',
        ghost: 'bg-transparent text-text hover:bg-surface-2',
        link: 'bg-transparent text-brand-700 underline-offset-4 hover:underline active:scale-100',
      },
      size: {
        default: 'h-11 px-5 py-2 text-sm',
        sm: 'h-9 px-3.5 text-sm',
        lg: 'h-12 px-6 text-base',
        xl: 'h-14 px-8 text-lg',
        icon: 'h-11 w-11',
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
