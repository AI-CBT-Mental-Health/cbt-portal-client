import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'

/** Round checkmark used to pick counselors for the compare sheet. */
export function CompareToggle({ checked, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="Chọn để so sánh"
      aria-pressed={checked}
      className={cn(
        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors duration-100',
        checked
          ? 'border-brand-600 bg-brand-600 text-white'
          : 'border-slate-300 bg-white text-transparent hover:border-slate-400',
      )}
    >
      <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
    </button>
  )
}
