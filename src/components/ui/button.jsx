import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

const variantClasses = {
  default:
    'bg-[var(--color-brand-600)] text-white hover:bg-[var(--color-brand-700)] shadow-sm',
  destructive: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  outline:
    'border border-[var(--color-border)] bg-transparent text-[var(--color-text)] hover:bg-[var(--color-surface-2)]',
  secondary:
    'bg-[var(--color-surface-2)] text-[var(--color-text)] hover:bg-[var(--color-border)]',
  ghost:
    'bg-transparent text-[var(--color-text)] hover:bg-[var(--color-surface-2)]',
  link: 'bg-transparent text-[var(--color-brand-600)] underline-offset-4 hover:underline',
  brand:
    'bg-[var(--gradient-eduwell)] text-white hover:opacity-90 shadow-sm',
}

const sizeClasses = {
  default: 'h-10 px-4 py-2 text-sm',
  sm: 'h-8 px-3 text-xs',
  lg: 'h-12 px-6 text-base',
  icon: 'h-10 w-10',
}

/**
 * Button primitive — shadcn-style API.
 *
 * @example
 *   <Button variant="brand" size="lg">Đăng nhập</Button>
 */
export const Button = forwardRef(function Button(
  { className, variant = 'default', size = 'default', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)] focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        variantClasses[variant] || variantClasses.default,
        sizeClasses[size] || sizeClasses.default,
        className,
      )}
      {...props}
    />
  )
})