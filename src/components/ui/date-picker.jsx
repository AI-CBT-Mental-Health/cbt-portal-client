import { format, parseISO } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { DayPicker, getDefaultClassNames } from 'react-day-picker'
import { vi } from 'react-day-picker/locale'

import { Button } from './button'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

export function DatePicker({ id, value, onChange, label = 'Chọn ngày', min, max, clearLabel = 'Xóa ngày đã chọn' }) {
  const [open, setOpen] = useState(false)
  const defaults = getDefaultClassNames()
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild><Button id={id} type="button" variant="outline" aria-label={label} className="mt-2 w-full justify-start"><CalendarDays size={16} />{value ? format(parseISO(value), 'dd/MM/yyyy') : label}</Button></PopoverTrigger>
    <PopoverContent className="w-auto p-3" align="start">
      <DayPicker disabled={[...(min ? [{ before: parseISO(min) }] : []), ...(max ? [{ after: parseISO(max) }] : [])]} mode="single" locale={vi} weekStartsOn={1} selected={value ? parseISO(value) : undefined} defaultMonth={value ? parseISO(value) : undefined}
        onSelect={(date) => { onChange(date ? format(date, 'yyyy-MM-dd') : ''); setOpen(false) }}
        classNames={{ ...defaults, months: 'relative', month_caption: 'flex h-10 items-center justify-center font-medium', nav: 'absolute inset-x-0 top-0 flex justify-between', button_previous: 'h-9 w-9 rounded-lg hover:bg-slate-100', button_next: 'h-9 w-9 rounded-lg hover:bg-slate-100', weekday: 'h-9 w-9 text-xs font-normal text-slate-500', day: 'p-0 text-center', day_button: 'h-9 w-9 cursor-pointer rounded-lg text-sm text-slate-900 hover:bg-brand-100 hover:text-brand-950 focus-visible:ring-2 focus-visible:ring-brand-600', selected: 'rounded-lg bg-brand-600 text-white [&_button]:text-white [&_button:hover]:bg-brand-700 [&_button:hover]:text-white', today: 'font-bold underline', outside: 'text-slate-400' }} />
      {value && <Button type="button" variant="ghost" className="mt-2 w-full" onClick={() => { onChange(''); setOpen(false) }}>{clearLabel}</Button>}
    </PopoverContent>
  </Popover>
}
