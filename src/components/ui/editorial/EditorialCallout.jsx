import { cn } from '@/lib/utils'

const TONES = {
  rose: 'border-rose-200 bg-rose-50',
  amber: 'border-amber-200 bg-amber-50',
  emerald: 'border-emerald-200 bg-emerald-50',
  slate: 'border-slate-200 bg-slate-50',
}

/**
 * @file EditorialCallout — callout trong editorial design.
 *
 * Thay thế cho `<Card><CardContent className="border-l-4 border-rose-500 bg-rose-50">`
 * — nhưng tone-on-tone hơn, hairline border trái (border-l-4 → border-l)
 * phù hợp với editorial restraint.
 *
 * Tone: rose (decline reason, crisis), amber (warning), emerald (success),
 * slate (note).
 *
 * @example
 *   <EditorialCallout tone="rose" label="Lý do từ chối" message="Lịch bận 14h." />
 */
export function EditorialCallout({
  tone = 'rose',
  label,
  message,
  children,
  className,
}) {
  return (
    <aside
      className={cn(
        'border-l border-r-0 border-t-0 border-b-0 px-4 py-3 text-[14px] leading-relaxed',
        TONES[tone] ?? TONES.rose,
        className,
      )}
      role={tone === 'rose' || tone === 'amber' ? 'note' : undefined}
    >
      {label && (
        <div className="mb-1 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-600">
          {label}
        </div>
      )}
      <p className="text-slate-700">{message ?? children}</p>
    </aside>
  )
}
