import { cn } from '@/lib/utils'

/**
 * Segmented progress for the intake wizard: one pill per step, plus a plain
 * text label so the position is never conveyed by colour alone.
 */
export function IntakeProgress({ step, steps }) {
  const current = steps[step - 1]
  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={steps.length}
      aria-valuenow={step}
      aria-label={`Phần ${step} trên ${steps.length}: ${current.title}`}
    >
      <div className="flex gap-1.5">
        {steps.map((s, i) => (
          <span
            key={s.key}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors duration-300',
              i < step ? 'bg-brand-600' : 'bg-slate-200',
            )}
          />
        ))}
      </div>
      <p className="mt-2 text-sm tabular-nums text-slate-600">
        Phần {step}/{steps.length} · {current.title}
      </p>
    </div>
  )
}
