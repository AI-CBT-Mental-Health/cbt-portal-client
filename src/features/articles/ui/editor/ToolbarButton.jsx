import { forwardRef } from 'react'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

/**
 * Icon button used in the editor toolbar.
 *
 * `onMouseDown` is prevented so clicking a button never steals focus/selection
 * from the editor (same behaviour as Word's ribbon). `aria-pressed` exposes
 * toggle state to screen readers.
 */
export const ToolbarButton = forwardRef(function ToolbarButton(
  { label, active = false, disabled = false, onClick, children, className, ...props },
  ref,
) {
  return (
    <Button
      ref={ref}
      variant="ghost"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'h-8 min-w-8 gap-0.5 rounded-md px-1.5 text-slate-700 hover:bg-slate-200/70 disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4',
        active && 'bg-brand-600/12 text-brand-800 hover:bg-brand-600/12',
        className,
      )}
      {...props}
    >
      {children}
    </Button>
  )
})

export function ToolbarDivider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-slate-300" />
}
