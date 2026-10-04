/**
 * @file DateNavigator — toolbar prev/next/today + view switcher.
 */

import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

export function DateNavigator({ label, onPrev, onNext, onToday, view, onViewChange }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={onPrev} aria-label="Trước">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={onToday}>
          Hôm nay
        </Button>
        <Button variant="outline" size="icon" onClick={onNext} aria-label="Sau">
          <ChevronRight className="h-4 w-4" />
        </Button>
        <h3 className="ml-2 text-base font-bold">{label}</h3>
      </div>
      <div className="flex items-center gap-1 rounded-md border border-[var(--color-border)] bg-white p-1">
        {['month', 'week', 'day', 'list'].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onViewChange?.(v)}
            className={cn(
              'rounded px-3 py-1 text-xs font-semibold transition',
              view === v
                ? 'bg-brand-500 text-white'
                : 'text-[var(--color-muted)] hover:text-brand-700',
            )}
          >
            {v === 'month' && 'Tháng'}
            {v === 'week' && 'Tuần'}
            {v === 'day' && 'Ngày'}
            {v === 'list' && 'Danh sách'}
          </button>
        ))}
      </div>
    </div>
  )
}