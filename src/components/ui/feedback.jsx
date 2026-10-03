import { cn } from '@/lib/utils'

/**
 * Skeleton primitive — loading placeholder.
 */
export function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-[var(--color-border)]', className)}
      {...props}
    />
  )
}

/**
 * Separator — horizontal or vertical line.
 */
export function Separator({ orientation = 'horizontal', className, ...props }) {
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={cn(
        'bg-[var(--color-border)]',
        orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
        className,
      )}
      {...props}
    />
  )
}

/**
 * Alert box — for inline messages (success/info/warning/error).
 */
export function Alert({ variant = 'info', className, children, ...props }) {
  const styles = {
    info: 'bg-sky-50 text-sky-900 border-sky-200',
    success: 'bg-green-50 text-green-900 border-green-200',
    warning: 'bg-amber-50 text-amber-900 border-amber-200',
    error: 'bg-red-50 text-red-900 border-red-200',
  }
  return (
    <div
      role="alert"
      className={cn('rounded-md border p-4 text-sm', styles[variant], className)}
      {...props}
    >
      {children}
    </div>
  )
}