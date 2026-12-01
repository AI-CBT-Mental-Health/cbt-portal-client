import { format, parseISO } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { DayPicker, getDefaultClassNames } from 'react-day-picker'
import { vi } from 'react-day-picker/locale'

import { Button } from './button'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

import { todayRange } from '@/shared/dateRange'

export function DateRangePicker({ id, value, onChange, label = 'Khoảng thời gian' }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState()
  const selected = { from: value?.from ? parseISO(value.from) : undefined, to: value?.to ? parseISO(value.to) : undefined }
  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); if (next) setDraft(selected) }}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" aria-label={label} className="h-11 w-full justify-start font-normal">
          <CalendarDays size={16} />
          {value?.from ? `${format(selected.from, 'dd/MM/yyyy')} – ${format(selected.to ?? selected.from, 'dd/MM/yyyy')}` : 'Tất cả thời gian'}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto max-w-[calc(100vw-2rem)] p-3">
        <DayPicker mode="range" locale={vi} weekStartsOn={1} selected={draft} defaultMonth={selected.from} onSelect={setDraft} classNames={{ ...getDefaultClassNames(), months: 'relative', month_caption: 'flex h-10 items-center justify-center font-medium', nav: 'absolute inset-x-0 top-0 flex justify-between', button_previous: 'h-9 w-9 rounded-lg hover:bg-slate-100', button_next: 'h-9 w-9 rounded-lg hover:bg-slate-100', weekday: 'h-9 w-9 text-xs text-slate-500', day_button: 'h-9 w-9 rounded-lg text-sm text-slate-900 hover:bg-brand-100 hover:text-brand-950 focus-visible:ring-2 focus-visible:ring-brand-600', selected: 'bg-brand-600 text-white [&_button]:text-white [&_button:hover]:bg-brand-700 [&_button:hover]:text-white', range_middle: 'bg-brand-100 text-brand-950 [&_button]:text-brand-950 [&_button:hover]:bg-brand-200 [&_button:hover]:text-brand-950', today: 'font-bold underline' }} />
        <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
          <Button size="sm" variant="outline" onClick={() => { onChange(todayRange()); setOpen(false) }}>Hôm nay</Button>
          <Button size="sm" variant="ghost" onClick={() => { onChange({ from: '', to: '' }); setOpen(false) }}>Tất cả</Button>
          <Button size="sm" disabled={!draft?.from} onClick={() => { onChange({ from: format(draft.from, 'yyyy-MM-dd'), to: format(draft.to ?? draft.from, 'yyyy-MM-dd') }); setOpen(false) }}>Áp dụng</Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
