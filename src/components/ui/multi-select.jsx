import * as PopoverPrimitive from '@radix-ui/react-popover'
import { Check, ChevronsUpDown, Search, X } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'

import { Badge } from './badge'

import { cn } from '@/lib/utils'

/**
 * @file multi-select.jsx — chọn nhiều giá trị qua popover, theo layout shadcn.
 *
 * Bố cục: ô chọn (chip + placeholder) → popover gồm ô tìm kiếm, danh sách
 * lựa chọn có dấu check bên phải, dòng đếm số đã chọn + nút xoá tất cả.
 *
 * VÌ SAO KHÔNG DÙNG `cmdk`: dự án chưa cài (xem `select.jsx`). Ô tìm kiếm ở đây
 * là `<input>` thuần — chỉ cần lọc theo nhãn, không cần fuzzy match hay
 * keyboard-navigation của Command.
 *
 * VÌ SAO TỰ CHUẨN HOÁ MÃ HOÁ: danh sách lựa chọn có thể chứa giá trị trùng
 * nghĩa (`Mindfulness` / `mindfulness`). `canonicalOptions()` gộp chúng lại để
 * không hiện 2 dòng cùng nghĩa và không lưu 2 giá trị khác hoa/thường.
 *
 * Props:
 *  - options:      Array<{ value: string, label: string, desc?: string, icon?: ReactNode }>
 *  - value:        string[] — các value đang chọn
 *  - onChange:     (next: string[]) => void
 *  - searchPlaceholder, placeholder, emptyText, disabled, className, ariaLabelledBy
 */

/** Chuẩn hoá 1 giá trị để so trùng: bỏ khoảng trắng thừa, hạ chữ thường. */
function normalizeKey(value) {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('vi')
}

/**
 * Gộp lựa chọn trùng nghĩa, giữ thứ tự xuất hiện và dùng nhãn của lần đầu.
 *
 * @param {Array<{value: string, label: string}>} options
 */
export function canonicalOptions(options) {
  const seen = new Map()
  for (const option of options) {
    const key = normalizeKey(option.value)
    if (!key || seen.has(key)) continue
    seen.set(key, option)
  }
  return [...seen.values()]
}

export function MultiSelect({
  id,
  options,
  value = [],
  onChange,
  placeholder = 'Chọn...',
  searchPlaceholder = 'Tìm kiếm...',
  disabled,
  className,
  ariaLabelledBy,
  emptyText = 'Không có lựa chọn nào.',
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const triggerRef = useRef(null)
  const labelId = useId()

  const uniqueOptions = useMemo(() => canonicalOptions(options), [options])

  // Value → option để render chip; nếu option không tồn tại nữa (data cũ) thì
  // vẫn hiện value raw để người dùng có thể bỏ chọn.
  const selectedSet = useMemo(
    () => new Set(value.map((item) => normalizeKey(item))),
    [value],
  )
  const selectedOptions = useMemo(
    () =>
      value.map(
        (item) =>
          uniqueOptions.find((option) => normalizeKey(option.value) === normalizeKey(item)) ?? {
            value: item,
            label: item,
          },
      ),
    [uniqueOptions, value],
  )

  const filteredOptions = useMemo(() => {
    const needle = normalizeKey(query)
    if (!needle) return uniqueOptions
    return uniqueOptions.filter((option) => normalizeKey(option.label).includes(needle))
  }, [query, uniqueOptions])

  const toggle = (optionValue) => {
    const key = normalizeKey(optionValue)
    if (selectedSet.has(key)) {
      onChange(value.filter((item) => normalizeKey(item) !== key))
      return
    }
    onChange([...value, optionValue])
  }

  const remove = (optionValue, event) => {
    event.stopPropagation()
    const key = normalizeKey(optionValue)
    onChange(value.filter((item) => normalizeKey(item) !== key))
  }

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery('')
      }}
    >
      <div
        className={cn(
          'flex min-h-10 w-full flex-wrap items-center gap-1 rounded-md border border-[var(--color-border)] bg-white px-2 py-1.5 text-sm transition-shadow',
          'focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/30',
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
              className="ml-0.5 rounded-sm p-0.5 hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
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
          <span className="truncate">{selectedOptions.length ? 'Chọn thêm' : placeholder}</span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
        </PopoverPrimitive.Trigger>
      </div>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={4}
          aria-labelledby={labelId}
          className={cn(
            'z-50 flex w-[var(--radix-popper-anchor-width)] flex-col overflow-hidden rounded-md border border-[var(--color-border)]',
            'bg-white text-[var(--color-text)] shadow-[var(--shadow-card)]',
            'data-[state=open]:animate-in data-[state=closed]:animate-out',
            'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
          )}
        >
          <div id={labelId} className="border-b border-[var(--color-border)] p-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-muted)]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-8 w-full rounded-sm border border-[var(--color-border)] bg-white pl-8 pr-2 text-sm outline-none placeholder:text-[var(--color-muted)] focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25"
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto p-1">
            {filteredOptions.length === 0 ? (
              <div className="px-2 py-3 text-center text-xs text-[var(--color-muted)]">
                {emptyText}
              </div>
            ) : (
              filteredOptions.map((option) => {
                const checked = selectedSet.has(normalizeKey(option.value))
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggle(option.value)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm',
                      'hover:bg-[var(--color-surface-2)] focus:bg-[var(--color-surface-2)] focus:outline-none',
                      checked && 'font-medium text-brand-700',
                    )}
                  >
                    {option.icon ? <span className="text-base">{option.icon}</span> : null}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{option.label}</span>
                      {option.desc && (
                        <span className="mt-0.5 block text-xs font-normal text-[var(--color-muted)]">
                          {option.desc}
                        </span>
                      )}
                    </span>
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center',
                        checked ? 'text-brand-600' : 'text-transparent',
                      )}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                )
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[var(--color-border)] px-2 py-1.5 text-xs text-[var(--color-muted)]">
            <span className="tabular-nums">Đã chọn {value.length}</span>
            <button
              type="button"
              disabled={value.length === 0}
              onClick={() => onChange([])}
              className="rounded-sm px-1.5 py-0.5 font-medium text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-not-allowed disabled:text-[var(--color-muted)] disabled:hover:bg-transparent"
            >
              Xoá tất cả
            </button>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
