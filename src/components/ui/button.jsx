import { cva } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * Button primitive — Apple-style.
 * - One filled accent (`default`/`brand`/`pill` share the same solid colour).
 * - `tinted`: the secondary capsule of every role page (iOS "tinted" button).
 * - Feedback is on PRESS (`active:scale-[0.97]`), never a hover lift.
 * - 12px continuous radius; `pill` is fully rounded.
 * - `asChild` (shadcn): render the styles onto the child, e.g. a router `<Link>`.
 *
 * @example
 *   <Button variant="brand" size="lg">Đăng nhập</Button>
 *   <Button variant="tinted" size="sm" asChild><Link to="/x">Xem</Link></Button>
 */
const buttonVariants = cva(
  cn(
    'inline-flex items-center justify-center gap-2 font-medium',
    'rounded-xl whitespace-nowrap select-none',
    'transition-[background-color,color,border-color,transform] duration-150 ease-out',
    'active:scale-[0.97]',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    '[&_svg]:size-4 [&_svg]:shrink-0',
  ),
  {
    variants: {
      variant: {
        default: 'bg-brand-600 text-white hover:bg-brand-700',
        brand: 'bg-brand-600 text-white hover:bg-brand-700',
        pill: 'rounded-full px-8 py-3 bg-brand-600 text-white hover:bg-brand-700 font-semibold',
        tinted:
          'rounded-full bg-brand-600/10 font-semibold text-brand-700 hover:bg-brand-600/[0.16]',
        destructive: 'bg-red-600 text-white hover:bg-red-700',
        'destructive-tinted':
          'rounded-full bg-red-600/10 font-semibold text-red-700 hover:bg-red-600/[0.16]',
        outline:
          'border border-slate-300 bg-transparent text-brand-700 hover:bg-brand-50 hover:border-brand-500',
        secondary: 'bg-surface-2 text-text hover:bg-border',
        ghost: 'bg-transparent text-text hover:bg-surface-2',
        link: 'bg-transparent text-brand-700 underline-offset-4 hover:underline active:scale-100',
      },
      size: {
        default: 'h-11 px-5 py-2 text-sm',
        sm: 'h-9 px-3.5 text-[13px]',
        lg: 'h-12 px-6 text-base',
        xl: 'h-14 px-8 text-lg',
        icon: 'h-11 w-11',
        'icon-sm': 'h-9 w-9',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export const Button = forwardRef(function Button(
  { className, variant, size, type = 'button', asChild = false, ...props },
  ref,
) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      ref={ref}
      // `type` only makes sense on a real <button>; a slotted <a> must not get it.
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
})

export { buttonVariants }
