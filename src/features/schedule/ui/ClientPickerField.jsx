/**
 * @file ClientPickerField — chọn bệnh nhân cho buổi hẹn.
 *
 * VÌ SAO CẦN (thay cho text input tự do):
 * Ô "Khách hàng" cũ là `<Input>` — therapist gõ tay tên vào, chỉ ghi được
 * `clientName` (string hiển thị), **không** ghi `clientId`. Mà `clientId` mới
 * là khóa để bệnh nhân nhìn thấy buổi hẹn của mình: BE ép
 * `clientId = req.user.id` khi client gọi `GET /schedule/sessions`.
 *
 * Hệ quả: tạo buổi từ lịch mà gõ tay tên → buổi không gắn với bệnh nhân
 * nào → bệnh nhân không thấy buổi hẹn, và tham vấn viên tưởng đã lên lịch.
 *
 * Nay chọn 1 bệnh nhân trong danh sách → set CẢ `clientId` (khóa) và
 * `clientName` (nhãn hiển thị), nên không còn đường tạo buổi "mồ côi".
 *
 * Danh sách lấy từ `GET /clients` — BE tự lọc theo vai trò: tham vấn viên
 * chỉ thấy bệnh nhân được gán cho mình.
 */

import { Check, ChevronsUpDown, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Badge } from '@/components/ui'
import { Button, Input, Popover, PopoverContent, PopoverTrigger } from '@/components/ui'
import { clientDisplayName } from '@/core/format/displayIdentity'
import { useMyClients } from '@/features/clients/data/useMyClients'
import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {string|null} props.value - `clientId` đang chọn
 * @param {(client: object|null) => void} props.onChange - gọi khi chọn / bỏ chọn
 * @param {string} [props.label]
 * @param {string} [props.id]
 * @param {string} [props.error] - thông báo lỗi (vd: chưa chọn khách hàng)
 * @param {object[]} [props.clients] - danh sách client (bỏ qua → tự fetch)
 * @param {string} [props.fallbackLabel] - tên hiển thị dự phòng khi `value`
 *   không nằm trong danh sách
 */
export function ClientPickerField({
  value,
  onChange,
  label = 'Khách hàng',
  id = 'sd-client',
  error,
  clients: clientsProp,
  /**
   * Tên hiển thị dự phòng khi `value` không nằm trong danh sách (vd buổi đã
   * tồn tại gắn với bệnh nhân không còn trong roster hiện tại). Không có
   * fallback này thì ô trống trơn — người dùng tưởng mất dữ liệu.
   */
  fallbackLabel,
}) {
  const query = useMyClients({ limit: 200 })
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const clients = useMemo(() => clientsProp ?? query.clients ?? [], [clientsProp, query.clients])

  const selected = useMemo(() => clients.find((c) => c.id === value) ?? null, [clients, value])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) => {
      const label = clientDisplayName(c).toLowerCase()
      const code = (c.uniqueCode || '').toLowerCase()
      return label.includes(q) || code.includes(q)
    })
  }, [clients, search])

  const handleSelect = (client) => {
    onChange?.(client)
    setOpen(false)
    setSearch('')
  }

  const selectedLabel = selected
    ? `${selected.nickname || clientDisplayName(selected)}${selected.uniqueCode ? ` · ${selected.uniqueCode}` : ''}`
    : (fallbackLabel ?? '')

  const triggerLabel = selectedLabel
    ? selectedLabel
    : error
      ? 'Chưa chọn khách hàng'
      : 'Chọn khách hàng…'

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-xs font-medium text-slate-600">
        {label}{' '}
        <span className="text-rose-600" aria-hidden="true">
          *
        </span>
      </label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-required="true"
            aria-expanded={open}
            aria-invalid={error ? 'true' : undefined}
            className={cn(
              'h-9 w-full justify-between px-3 text-sm font-normal',
              !selected && 'text-slate-500',
              error && 'border-rose-400',
            )}
          >
            <span className="truncate">{triggerLabel}</span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[--radix-popover-trigger-width] p-0">
          <div className="flex items-center gap-2 border-b border-slate-900/[0.06] px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo biệt danh hoặc @mã định danh…"
              aria-label="Tìm khách hàng"
              className="h-8 border-0 px-0 text-sm shadow-none focus-visible:ring-0"
            />
          </div>
          <ul
            role="listbox"
            aria-label="Danh sách khách hàng"
            className="max-h-60 overflow-y-auto p-1"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-slate-500">
                {clients.length === 0
                  ? 'Chưa có bệnh nhân nào trong danh sách.'
                  : 'Không tìm thấy khách hàng phù hợp.'}
              </li>
            ) : (
              filtered.map((c) => {
                const isSelected = c.id === value
                return (
                  <li key={c.id} role="none">
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(c)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                        'hover:bg-slate-900/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600',
                        isSelected && 'bg-brand-50',
                      )}
                    >
                      <Check
                        className={cn(
                          'h-4 w-4 shrink-0 text-brand-600',
                          !isSelected && 'invisible',
                        )}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate">{clientDisplayName(c)}</span>
                      {c.uniqueCode ? (
                        <Badge variant="info" className="shrink-0 font-mono text-[11px]">
                          {c.uniqueCode}
                        </Badge>
                      ) : null}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </PopoverContent>
      </Popover>
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  )
}
