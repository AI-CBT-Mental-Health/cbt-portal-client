import { cva } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Badge primitive — semantic colors for status, severity, role tags.
 *
 * Variants:
 * - default: brand filled
 * - brand: brand soft (low intensity)
 * - low/medium/high: PHQ-9 risk levels
 * - success/warning/danger/info: status
 * - outline: bordered
 * - glass: gradient text on glass
 */
const badgeVariants = cva(
  cn(
    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5',
    'text-xs font-medium whitespace-nowrap',
    'transition-colors duration-200',
  ),
  {
    variants: {
      variant: {
        default:
          'bg-brand-600 text-white shadow-sm',
        brand:
          'bg-brand-50 text-brand-700',
        low:
          'bg-[rgba(16,185,129,0.12)] text-[#047857]',
        medium:
          'bg-[rgba(245,158,11,0.12)] text-[#b45309]',
        high:
          'bg-[rgba(239,68,68,0.12)] text-[#b91c1c]',
        success:
          'bg-[rgba(34,197,94,0.12)] text-[#15803d]',
        warning:
          'bg-[rgba(234,179,8,0.14)] text-[#a16207]',
        danger:
          'bg-[rgba(220,38,38,0.12)] text-[#b91c1c]',
        info:
          'bg-[rgba(14,165,233,0.12)] text-[#0369a1]',
        outline:
          'border border-[var(--color-border)] text-[var(--color-text)] bg-transparent',
        glass:
          'bg-white/10 backdrop-blur-sm text-white border border-white/20',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { badgeVariants }
