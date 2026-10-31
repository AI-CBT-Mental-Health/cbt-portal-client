import { cn } from '@/lib/utils'

/**
 * Skeleton primitive — loading placeholder.
 * Uses animate-shimmer utility (defined in index.css).
 */
export function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn(
        'animate-shimmer rounded-md',
        className,
      )}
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
 * Alert box — for inline messages.
 * Variants: info, success, warning, error, brand, crisis
 */
export function Alert({ variant = 'info', className, children, ...props }) {
  const styles = {
    info: 'bg-sky-50 text-sky-900 border-sky-200',
    success: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    warning: 'bg-amber-50 text-amber-900 border-amber-200',
    error: 'bg-rose-50 text-rose-900 border-rose-200',
    neutral: 'bg-slate-50 text-slate-900 border-slate-200',
    brand: 'bg-brand-50 text-brand-800 border-brand-200',
    crisis: 'bg-emergency text-red-900 border-red-200 border-l-4',
  }
  return (
    <div
      role="alert"
      className={cn(
        'rounded-md border p-4 text-sm',
        styles[variant],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

/**
 * AlertTitle — heading trong Alert (shadcn-style).
 */
export function AlertTitle({ className, children, ...props }) {
  return (
    <h5 className={cn('mb-1 font-medium leading-none tracking-tight', className)} {...props}>
      {children}
    </h5>
  )
}

/**
 * AlertDescription — body trong Alert (shadcn-style).
 */
export function AlertDescription({ className, children, ...props }) {
  return (
    <div className={cn('text-sm [&_p]:leading-relaxed', className)} {...props}>
      {children}
    </div>
  )
}
