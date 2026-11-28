import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * Input primitive — shadcn-style.
 */
export const Input = forwardRef(function Input({ className, type = 'text', ...props }, ref) {
  return (
    <input
      type={type}
      ref={ref}
      className={cn(
        'flex h-11 w-full rounded-lg border border-slate-300 bg-[var(--color-surface)] px-3.5 py-2 text-base sm:text-sm',
        'placeholder:text-[var(--color-muted)]',
        'transition-[border-color,box-shadow] duration-150',
        'focus-visible:outline-none focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-600/20',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'file:border-0 file:bg-transparent file:text-sm file:font-medium',
        className,
      )}
      {...props}
    />
  )
})

/**
 * Textarea primitive.
 */
export const Textarea = forwardRef(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-[88px] w-full rounded-lg border border-slate-300 bg-[var(--color-surface)] px-3.5 py-2.5 text-base sm:text-sm',
        'placeholder:text-[var(--color-muted)]',
        'transition-[border-color,box-shadow] duration-150',
        'focus-visible:outline-none focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-600/20',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
})

/**
 * Label primitive.
 */
export const Label = forwardRef(function Label({ className, ...props }, ref) {
  return (
    // eslint-disable-next-line jsx-a11y/label-has-associated-control -- Primitive Label không biết control của nó; consumer truyền `htmlFor` qua props.
    <label
      ref={ref}
      className={cn(
        'text-sm font-medium leading-none text-[var(--color-text)] peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        className,
      )}
      {...props}
    />
  )
})