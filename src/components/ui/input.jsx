import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * Input primitive — shadcn-style.
 *
 * `required` vẫn để native (browser validation + semantics), đồng thời thêm
 * `aria-required` vì một số control tuỳ biến/AT chỉ đọc thuộc tính ARIA.
 * `aria-required` truyền tường minh luôn thắng giá trị suy ra từ `required`.
 */
export const Input = forwardRef(function Input(
  { className, type = 'text', required, 'aria-required': ariaRequired, ...props },
  ref,
) {
  return (
    <input
      type={type}
      ref={ref}
      required={required}
      aria-required={ariaRequired ?? (required ? 'true' : undefined)}
      className={cn(
        'flex h-11 w-full rounded-lg border border-slate-300 bg-[var(--color-surface)] px-3.5 py-2 text-base sm:text-sm',
        'placeholder:text-[var(--color-muted)]',
        'transition-[border-color,box-shadow] duration-150',
        'focus-visible:outline-none focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-600/20',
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
export const Textarea = forwardRef(function Textarea(
  { className, required, 'aria-required': ariaRequired, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      required={required}
      aria-required={ariaRequired ?? (required ? 'true' : undefined)}
      className={cn(
        'flex min-h-[88px] w-full rounded-lg border border-slate-300 bg-[var(--color-surface)] px-3.5 py-2.5 text-base sm:text-sm',
        'placeholder:text-[var(--color-muted)]',
        'transition-[border-color,box-shadow] duration-150',
        'focus-visible:outline-none focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-600/20',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
})

/**
 * Label primitive.
 *
 * `required` là prop của primitive (không phải thuộc tính HTML của `label`):
 * render dấu `*` màu đỏ, ẩn với screen reader vì control đã tự mang
 * `aria-required`. Không truyền `required` xuống thẻ `label`.
 */
export const Label = forwardRef(function Label(
  { className, required, children, ...props },
  ref,
) {
  return (
    // eslint-disable-next-line jsx-a11y/label-has-associated-control -- Primitive Label không biết control của nó; consumer truyền `htmlFor` qua props.
    <label
      ref={ref}
      className={cn(
        'text-sm font-medium leading-none text-[var(--color-text)] peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        className,
      )}
      {...props}
    >
      {children}
      {required ? (
        <span className="ml-0.5 text-rose-600" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  )
})
