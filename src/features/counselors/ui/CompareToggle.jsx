import { Check } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Round checkmark used to pick counselors for the compare sheet. */
export function CompareToggle({ checked, onToggle }) {
  return (
    <Button
      variant="ghost"
      onClick={onToggle}
      aria-label="Chọn để so sánh"
      aria-pressed={checked}
      className={cn(
        '!h-5 !w-5 shrink-0 rounded border !p-0 text-transparent hover:bg-transparent',
        checked
          ? 'border-brand-600 bg-brand-600 text-white hover:bg-brand-600'
          : 'border-slate-300 bg-white hover:border-slate-400',
      )}
    >
      <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
    </Button>
  )
}
