import { Wind } from 'lucide-react'
import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

/** 4-7-8 breathing: the label cycles, the CSS animation does the movement. */
const PHASES = [
  { key: 'in', label: 'Hít vào', hint: 'bốn giây, đầy một hơi', ms: 4000 },
  { key: 'hold', label: 'Giữ lại', hint: 'bảy giây, không vội', ms: 7000 },
  { key: 'out', label: 'Thở ra', hint: 'tám giây, buông ra', ms: 8000 },
]

/**
 * A breathing circle that doubles as the "begin" button. The pause is the
 * point: it gives someone about to answer sensitive questions one slow breath
 * first. Disabled until consent is given.
 */
export function BreathAnchor({ ready, onClick }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const id = setTimeout(() => setIndex((i) => (i + 1) % PHASES.length), PHASES[index].ms)
    return () => clearTimeout(id)
  }, [index])

  const phase = PHASES[index]

  return (
    <div className="flex flex-col items-center gap-4 py-4">
      <Button
        variant="ghost"
        onClick={onClick}
        disabled={!ready}
        aria-label="Bắt đầu — khi bạn sẵn sàng"
        className="group relative h-44 w-44 rounded-full disabled:cursor-not-allowed"
      >
        <span
          className="ed-breathe-outer absolute inset-0 rounded-full bg-brand-600/15"
          aria-hidden="true"
        />
        <span
          className="ed-breathe absolute inset-6 rounded-full bg-brand-600/20"
          aria-hidden="true"
        />
        <span
          className={cn(
            'relative flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-full text-white shadow-lg transition-[transform,background-color] duration-100 group-enabled:group-active:scale-95',
            ready ? 'bg-brand-600' : 'bg-slate-300',
          )}
        >
          <Wind className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          <span className="text-xs font-semibold">{ready ? 'Sẵn sàng' : 'Chưa'}</span>
        </span>
      </Button>

      <div className="text-center" aria-hidden="true">
        <p className="text-lg font-semibold text-slate-900">{phase.label}</p>
        <p className="mt-0.5 text-sm text-slate-600">{phase.hint}</p>
      </div>

      <p className="max-w-xs text-center text-sm leading-relaxed text-slate-600">
        Một hơi thở trước khi bắt đầu. Chạm vòng tròn khi bạn đã sẵn sàng.
      </p>
    </div>
  )
}
