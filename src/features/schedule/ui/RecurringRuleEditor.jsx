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
      <Button
        variant="tinted"
        className="w-full justify-start"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <Repeat aria-hidden="true" />
        {open ? 'Thu gọn lịch lặp' : 'Thêm lịch lặp'}
      </Button>
      {open && (
        <div className="space-y-3 rounded-2xl bg-slate-900/[0.03] p-4">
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
              <label htmlFor="rr-interval" className="text-xs font-semibold">Lặp mỗi</label>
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
              <label htmlFor="rr-count" className="text-xs font-semibold">Số lần</label>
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
                  <Button
                    key={d.code}
                    size="sm"
                    variant={byDay.includes(d.code) ? 'brand' : 'tinted'}
                    className="min-w-11 px-3 text-xs"
                    onClick={() => toggleDay(d.code)}
                    aria-pressed={byDay.includes(d.code)}
                  >
                    {d.label}
                  </Button>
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
            <Button variant="destructive-tinted" size="sm" onClick={onRemove}>
              Xóa lịch lặp
            </Button>
          )}
        </div>
      )}
    </div>
  )
}