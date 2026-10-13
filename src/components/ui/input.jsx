import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * Input primitive — shadcn-style.
 */
export const Input = forwardRef(function Input({ className, type = 'text', ...props }, ref) {
  return (
    <input
      type={type}
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm',
        'placeholder:text-[var(--color-muted)]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)] focus-visible:ring-offset-1',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'file:border-0 file:bg-transparent file:text-sm file:font-medium',
        className,
      )}
      {...props}
    />
  )
})

/**
 * Textarea primitive.
 */
export const Textarea = forwardRef(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-[80px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm',
        'placeholder:text-[var(--color-muted)]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
})

/**
 * Label primitive.
 */
export const Label = forwardRef(function Label({ className, ...props }, ref) {
  return (
    // eslint-disable-next-line jsx-a11y/label-has-associated-control -- Primitive Label không biết control của nó; consumer truyền `htmlFor` qua props.
    <label
      ref={ref}
      className={cn(
        'text-sm font-medium leading-none text-[var(--color-text)] peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        className,
      )}
      {...props}
    />
  )
})

/**
 * NativeSelect (raw HTML <select>) — giữ lại vì 6 caller đang dùng pattern
 * `<Select><option/></Select>` cho filter dropdown đơn giản. Khi nào migrate
 * sang Radix Select thì đổi tên import, không cần sửa nơi dùng.
 *
 * Nếu cần multi-select hoặc search, dùng `Select` (Radix shadcn) hoặc
 * `MultiSelect` trong cùng thư mục.
 */
export const NativeSelect = forwardRef(function NativeSelect({ className, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  )
})

/** Alias giữ tên cũ để 6 caller hiện tại không phải sửa. Sẽ deprecate dần. */
export const Select = NativeSelect