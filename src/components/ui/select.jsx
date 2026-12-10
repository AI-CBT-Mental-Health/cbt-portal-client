import * as SelectPrimitive from '@radix-ui/react-select'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * @file select.jsx — shadcn-style Select wrapper quanh `@radix-ui/react-select`.
 *
 * Dùng cho cả 2 case:
 *  - Single: chỉ chọn 1 (vd "Hiển thị đáp án").
 *  - Multi:  dùng `<Select>` lặp lại + toggle (dùng MultiSelect ở dưới
 *           cho UI gọn hơn, vd chọn nhiều dạng câu hỏi).
 *
 * Lý do wrap ở đây thay vì dùng thẳng Radix:
 *  1. Style đồng nhất với Button/Input/Card — dùng CSS var dự án.
 *  2. Có thể đổi implementation (vd đổi sang Native HTML) mà không sửa nơi gọi.
 *  3. Tự quản lý icon, animation, focus ring giống Input.
 */

export const Select = SelectPrimitive.Root

/**
 * Trigger hiển thị giá trị đang chọn. Bắt buộc dùng `asChild` hoặc render
 * 1 button — Radix yêu cầu đây là nút để mở popover.
 */
export const SelectTrigger = forwardRef(function SelectTrigger(
  { className, children, required, 'aria-required': ariaRequired, ...props },
  ref,
) {
  return (
    <SelectPrimitive.Trigger
      ref={ref}
      // `required` không phải thuộc tính hợp lệ của button → chỉ chuyển thành
      // ARIA. Giá trị `aria-required` tường minh luôn thắng.
      aria-required={ariaRequired ?? (required ? 'true' : undefined)}
      className={cn(
        'flex h-10 w-full items-center justify-between rounded-md border border-[var(--color-border)] bg-white px-3 py-2 text-sm',
        'placeholder:text-[var(--color-muted)]',
        'focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'data-[placeholder]:text-[var(--color-muted)]',
        '[&>span]:line-clamp-1',
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDown className="h-4 w-4 shrink-0 opacity-60" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
})

/**
 * Nội dung dropdown. `position="popper"` để menu canh theo trigger, tránh
 * tràn viewport khi dùng trong form dài.
 */
export const SelectContent = forwardRef(function SelectContent(
  { className, children, position = 'popper', ...props },
  ref,
) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={ref}
        position={position}
        className={cn(
          'relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-md border border-[var(--color-border)]',
          'bg-white text-[var(--color-text)] shadow-[var(--shadow-card)]',
          'data-[state=open]:animate-in data-[state=closed]:animate-out',
          'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
          'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
          position === 'popper' &&
            'data-[side=bottom]:translate-y-1 data-[side=top]:-translate-y-1',
          className,
        )}
        {...props}
      >
        <SelectPrimitive.ScrollUpButton className="flex h-7 cursor-default items-center justify-center">
          <ChevronUp className="h-4 w-4" />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport
          className={cn(
            'p-1',
            position === 'popper' &&
              'h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]',
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="flex h-7 cursor-default items-center justify-center">
          <ChevronDown className="h-4 w-4" />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
})

/** 1 dòng trong dropdown. */
export const SelectItem = forwardRef(function SelectItem(
  { className, children, ...props },
  ref,
) {
  return (
    <SelectPrimitive.Item
      ref={ref}
      className={cn(
        'relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none',
        'focus:bg-[var(--color-surface-2)] focus:text-[var(--color-text)]',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Check className="h-4 w-4 text-brand-600" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
})

/** Dải phân cách giữa các nhóm item. */
export const SelectSeparator = forwardRef(function SelectSeparator(
  { className, ...props },
  ref,
) {
  return (
    <SelectPrimitive.Separator
      ref={ref}
      className={cn('-mx-1 my-1 h-px bg-[var(--color-border)]', className)}
      {...props}
    />
  )
})

/** Nhãn nhóm item (không chọn được). */
export const SelectLabel = forwardRef(function SelectLabel(
  { className, ...props },
  ref,
) {
  return (
    <SelectPrimitive.Label
      ref={ref}
      className={cn('px-2 py-1.5 text-xs font-semibold text-[var(--color-muted)]', className)}
      {...props}
    />
  )
})

/** Re-export Primitive Group + Value (cho caller dùng multi-select / controlled). */
export const SelectGroup = SelectPrimitive.Group
export const SelectValue = SelectPrimitive.Value
