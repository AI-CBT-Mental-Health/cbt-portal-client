import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * Progress bar — shadcn-style với cbt-eduwell gradient.
 */
export const Progress = forwardRef(function Progress({ value = 0, className, ...props }, ref) {
  const pct = Math.min(100, Math.max(0, value))
  return (
    <div
      ref={ref}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-brand-50', className)}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      {...props}
    >
      <div
        className="h-full rounded-full bg-eduwell transition-all duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
})