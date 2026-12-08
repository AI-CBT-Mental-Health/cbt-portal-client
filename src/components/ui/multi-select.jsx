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
  ariaLabelledBy,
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
      <div
        className={cn(
          'flex min-h-10 w-full flex-wrap items-center gap-1 rounded-md border border-[var(--color-border)] bg-white px-2 py-1.5 text-sm',
          'focus-within:ring-2 focus-within:ring-brand-500/40 focus-within:border-brand-500',
          disabled && 'cursor-not-allowed opacity-50',
          className,
        )}
      >
        {selectedOptions.map((option) => (
          <Badge key={option.value} variant="brand" className="gap-1 text-[11px]">
            {option.icon ? <span className="text-xs">{option.icon}</span> : null}
            {option.label}
            <button
              type="button"
              aria-label={`Bỏ chọn ${option.label}`}
              disabled={disabled}
              onClick={(event) => remove(option.value, event)}
              className="ml-0.5 rounded-sm hover:bg-white/20"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
        <PopoverPrimitive.Trigger
          ref={triggerRef}
          id={id}
          disabled={disabled}
          aria-label={selectedOptions.length ? 'Chọn thêm giá trị' : placeholder}
          aria-labelledby={ariaLabelledBy}
          className={cn(
            'inline-flex min-h-7 flex-1 items-center justify-between gap-2 rounded-sm px-1 text-left text-sm',
            'text-[var(--color-muted)] hover:text-[var(--color-text)] focus:outline-none',
            'disabled:cursor-not-allowed',
          )}
        >
          <span>{selectedOptions.length ? 'Chọn thêm' : placeholder}</span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-60" />
        </PopoverPrimitive.Trigger>
      </div>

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
                    <span className="min-w-0 flex-1">
                      <span className="block">{o.label}</span>
                      {o.desc && <span className="mt-0.5 block text-xs text-[var(--color-muted)]">{o.desc}</span>}
                    </span>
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
