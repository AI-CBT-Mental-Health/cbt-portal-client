/**
 * @file RecurringRuleEditor — form tạo/sửa recurring rule.
 */

import { Repeat } from 'lucide-react'
import { useState } from 'react'

import { Button, Input } from '@/components/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const DAYS = [
  { code: 'MO', label: 'T2' },
  { code: 'TU', label: 'T3' },
  { code: 'WE', label: 'T4' },
  { code: 'TH', label: 'T5' },
  { code: 'FR', label: 'T6' },
  { code: 'SA', label: 'T7' },
  { code: 'SU', label: 'CN' },
]

export function RecurringRuleEditor({ rule, onChange, onRemove }) {
  const [open, setOpen] = useState(false)
  const [byDay, setByDay] = useState(rule?.byDay || [])

  const toggleDay = (code) => {
    const next = byDay.includes(code) ? byDay.filter((d) => d !== code) : [...byDay, code]
    setByDay(next)
    onChange?.({ ...rule, byDay: next })
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 rounded-md bg-brand-50 px-3 py-2 text-left text-sm font-semibold text-brand-700 hover:bg-brand-100"
      >
        <Repeat className="h-4 w-4" />
        {open ? '− Thu gọn' : '+ Thêm recurring rule'}
      </button>
      {open && (
        <div className="space-y-2 rounded-md border bg-brand-50/30 p-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="rr-frequency" className="text-xs font-semibold">Tần suất</label>
              <Select
                id="rr-frequency"
                value={rule?.frequency || 'weekly'}
                onValueChange={(v) => onChange?.({ ...rule, frequency: v })}
              >
                <SelectTrigger
                  id="rr-frequency"
                  className="cbt-input-pill h-9 w-full text-sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Hàng ngày</SelectItem>
                  <SelectItem value="weekly">Hàng tuần</SelectItem>
                  <SelectItem value="monthly">Hàng tháng</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label htmlFor="rr-interval" className="text-xs font-semibold">Mỗi (interval)</label>
              <Input
                id="rr-interval"
                type="number"
                value={rule?.interval || 1}
                onChange={(e) => onChange?.({ ...rule, interval: Number(e.target.value) })}
                min="1"
                max="52"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="rr-count" className="text-xs font-semibold">Số lần (count)</label>
              <Input
                id="rr-count"
                type="number"
                value={rule?.count || 8}
                onChange={(e) => onChange?.({ ...rule, count: Number(e.target.value) })}
                min="1"
                max="100"
              />
            </div>
          </div>

          {rule?.frequency === 'weekly' && (
            // Nhóm nút chọn ngày trong tuần: không phải một control duy nhất nên
            // dùng fieldset/legend thay vì <label> trần.
            <fieldset className="space-y-1">
              <legend className="text-xs font-semibold">Lặp vào các ngày</legend>
              <div className="flex flex-wrap gap-1">
                {DAYS.map((d) => (
                  <button
                    key={d.code}
                    type="button"
                    onClick={() => toggleDay(d.code)}
                    className={`rounded-full border-2 px-3 py-1 text-xs font-bold transition ${
                      byDay.includes(d.code)
                        ? 'border-brand-500 bg-brand-500 text-white'
                        : 'border-[var(--color-border)] hover:border-brand-300'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="rr-time" className="text-xs font-semibold">Giờ trong ngày</label>
              <Input
                id="rr-time"
                type="time"
                value={rule?.timeOfDay || '09:00'}
                onChange={(e) => onChange?.({ ...rule, timeOfDay: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="rr-end-date" className="text-xs font-semibold">Ngày kết thúc</label>
              <Input
                id="rr-end-date"
                type="date"
                value={rule?.endDate ? rule.endDate.split('T')[0] : ''}
                onChange={(e) =>
                  onChange?.({ ...rule, endDate: e.target.value ? `${e.target.value}T00:00:00+07:00` : null })
                }
              />
            </div>
          </div>

          {onRemove && (
            <Button variant="ghost" size="sm" onClick={onRemove} className="text-red-500">
              Xóa recurring
            </Button>
          )}
        </div>
      )}
    </div>
  )
}