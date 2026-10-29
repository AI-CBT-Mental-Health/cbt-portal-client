import { cva } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Badge primitive — Apple-style tinted capsules for status, severity, role.
 * Text colours are the dark system shades so each tint passes 4.5:1.
 *
 * Variants:
 * - default: solid accent
 * - brand: accent tint
 * - low/medium/high: PHQ-9 risk levels
 * - success/warning/danger/info: status
 * - outline: hairline border
 * - glass: translucent over photography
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
        default: 'bg-brand-600 text-white',
        brand: 'bg-brand-50 text-brand-700',
        low: 'bg-[rgba(52,199,89,0.14)] text-[#1d7032]',
        medium: 'bg-[rgba(255,159,10,0.16)] text-[#8a4b00]',
        high: 'bg-[rgba(255,59,48,0.12)] text-[#c1121f]',
        success: 'bg-[rgba(52,199,89,0.14)] text-[#1d7032]',
        warning: 'bg-[rgba(255,159,10,0.16)] text-[#8a4b00]',
        danger: 'bg-[rgba(255,59,48,0.12)] text-[#c1121f]',
        info: 'bg-[rgba(0,113,227,0.1)] text-[#0066cc]',
        outline: 'border border-slate-300 text-[var(--color-text)] bg-transparent',
        glass: 'bg-white/15 backdrop-blur-md text-white border border-white/25',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
