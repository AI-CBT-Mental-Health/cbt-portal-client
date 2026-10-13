import * as PopoverPrimitive from '@radix-ui/react-popover'
import { Check, ChevronsUpDown, X } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'

import { Badge } from './badge'

import { cn } from '@/lib/utils'

/**
 * @file multi-select.jsx — chọn nhiều giá trị qua popover + checkbox,
 * không phụ thuộc Command (cmdk) để giữ bundle nhỏ.
 *
 * Khác shadcn gốc: dự án này chưa cài `cmdk`, nên dùng popover thuần + list
 * cuộn. UX gần giống: gõ filter không có, nhưng với 14 dạng câu hỏi thì
 * scroll đủ — không cần search.
 *
 * Props:
 *  - options:      Array<{ value: string, label: string, icon?: ReactNode }>
 *  - value:        string[] — các value đang chọn
 *  - onChange:     (next: string[]) => void
 *  - placeholder:  string
 *  - disabled?:    boolean
 */
export function MultiSelect({
  id,
  options,
  value = [],
  onChange,
  placeholder = 'Chọn...',
  disabled,
  className,
  emptyText = 'Không có lựa chọn nào.',
}) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef(null)
  const labelId = useId()

  // Value → option để render chip; nếu option không tồn tại nữa (data cũ)
  // thì vẫn hiện value raw để user có thể bỏ chọn.
  const selectedSet = useMemo(() => new Set(value), [value])
  const selectedOptions = useMemo(
    () => options.filter((o) => selectedSet.has(o.value)),
    [options, selectedSet],
  )

  const toggle = (v) => {
    if (selectedSet.has(v)) onChange(value.filter((x) => x !== v))
    else onChange([...value, v])
  }

  const remove = (v, e) => {
    e.stopPropagation()
    onChange(value.filter((x) => x !== v))
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger
        ref={triggerRef}
        id={id}
        disabled={disabled}
        className={cn(
          'flex min-h-10 w-full items-center justify-between rounded-md border border-[var(--color-border)] bg-white px-2 py-1.5 text-sm',
          'focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
      >
        <div className="flex flex-1 flex-wrap items-center gap-1 overflow-hidden">
          {selectedOptions.length === 0 ? (
            <span className="px-1 text-[var(--color-muted)]">{placeholder}</span>
          ) : (
            selectedOptions.map((o) => (
              <Badge key={o.value} variant="brand" className="gap-1 text-[10px]">
                {o.icon ? <span className="text-xs">{o.icon}</span> : null}
                {o.label}
                <button
                  type="button"
                  aria-label={`Bỏ chọn ${o.label}`}
                  onClick={(e) => remove(o.value, e)}
                  className="ml-0.5 rounded-sm hover:bg-white/20"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))
          )}
        </div>
        <ChevronsUpDown className="ml-1 h-4 w-4 shrink-0 opacity-60" />
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={4}
          aria-labelledby={labelId}
          className={cn(
            'z-50 w-[var(--radix-popper-anchor-width)] overflow-hidden rounded-md border border-[var(--color-border)]',
            'bg-white text-[var(--color-text)] shadow-[var(--shadow-card)]',
            'data-[state=open]:animate-in data-[state=closed]:animate-out',
            'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
          )}
        >
          <div id={labelId} className="max-h-72 overflow-y-auto p-1">
            {options.length === 0 ? (
              <div className="px-2 py-3 text-center text-xs text-[var(--color-muted)]">
                {emptyText}
              </div>
            ) : (
              options.map((o) => {
                const checked = selectedSet.has(o.value)
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggle(o.value)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm',
                      'hover:bg-[var(--color-surface-2)] focus:bg-[var(--color-surface-2)] focus:outline-none',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                        checked
                          ? 'border-brand-500 bg-brand-500 text-white'
                          : 'border-[var(--color-border)] bg-white',
                      )}
                    >
                      {checked ? <Check className="h-3 w-3" /> : null}
                    </span>
                    {o.icon ? <span className="text-base">{o.icon}</span> : null}
                    <span className="flex-1 truncate">{o.label}</span>
                  </button>
                )
              })
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
