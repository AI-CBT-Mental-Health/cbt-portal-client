/**
 * @file DateNavigator — toolbar prev/next/today + view switcher.
 *
 * EDITORIAL REDESIGN (Phase 4.5):
 *  - View switcher: `rounded-md border bg-white` + `bg-brand-500 text-white`
 *    (heavy pill active) → editorial underline tab strip (giống EditorialTabBar).
 *  - Label: text-base font-bold → serif font (font-medium tracking-[-0.015em]).
 *
 * Vì sao: lịch là nơi user chuyển view thường xuyên (Tháng/Tuần/Ngày/Danh
 * sách). Box nặng với active background brand-500 "đập" vào mắt. Editorial
 * dùng underline 2px slate-900 — tone-on-tone, scan nhanh hơn.
 */

import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

const VIEW_LABELS = {
  month: 'Tháng',
  week: 'Tuần',
  day: 'Ngày',
  list: 'Danh sách',
}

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
        <h3
          className="ml-2 text-[18px] font-medium tracking-[-0.015em] text-slate-900"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {label}
        </h3>
      </div>
      <div role="tablist" aria-label="Chuyển view lịch" className="flex items-baseline gap-4">
        {['month', 'week', 'day', 'list'].map((v) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => onViewChange?.(v)}
            className={cn(
              'relative -mb-px border-b-2 pb-1 text-[12px] font-medium uppercase tracking-[0.14em] transition',
              view === v
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-700',
            )}
          >
            {VIEW_LABELS[v]}
          </button>
        ))}
      </div>
    </div>
  )
}
