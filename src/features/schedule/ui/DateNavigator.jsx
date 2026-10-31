/**
 * @file DateNavigator — Apple Calendar–style toolbar.
 *
 * Left: prev / "Hôm nay" / next as quiet tinted capsules (shadcn `Button`).
 * Right: the view switcher as an iOS segmented control (`EditorialTabBar`),
 * because Month/Week/Day/List are "one of these" choices over the same data,
 * not page navigation. The range label lives in the page header, so it is not
 * repeated here. Prev/next are hidden in list view (it is not date-paged).
 */

import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { EditorialTabBar } from '@/components/ui/editorial/EditorialTabBar'

const VIEW_TABS = [
  { id: 'month', label: 'Tháng' },
  { id: 'week', label: 'Tuần' },
  { id: 'day', label: 'Ngày' },
  { id: 'list', label: 'Danh sách' },
]

export function DateNavigator({ onPrev, onNext, onToday, view, onViewChange }) {
  const paged = view !== 'list'

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-1.5">
        {paged && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full text-slate-700 hover:bg-slate-900/[0.05]"
            onClick={onPrev}
            aria-label="Trước"
          >
            <ChevronLeft />
          </Button>
        )}
        <Button variant="tinted" size="sm" onClick={onToday}>
          Hôm nay
        </Button>
        {paged && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full text-slate-700 hover:bg-slate-900/[0.05]"
            onClick={onNext}
            aria-label="Sau"
          >
            <ChevronRight />
          </Button>
        )}
      </div>
      <EditorialTabBar tabs={VIEW_TABS} active={view} onChange={onViewChange} />
    </div>
  )
}
