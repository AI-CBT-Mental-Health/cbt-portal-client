import { cva } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[var(--color-brand-600)] text-white',
        brand: 'border-transparent bg-[var(--color-brand-50)] text-[var(--color-brand-700)]',
        success: 'border-transparent bg-green-100 text-green-800',
        warning: 'border-transparent bg-amber-100 text-amber-800',
        danger: 'border-transparent bg-red-100 text-red-800',
        info: 'border-transparent bg-sky-100 text-sky-800',
        outline: 'border-[var(--color-border)] text-[var(--color-text)]',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

/**
 * Badge primitive — semantic colors for status, severity, role tags.
 */
export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}