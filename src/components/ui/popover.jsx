import { cn } from "cn"
import { Popover as PopoverPrimitive } from "radix-ui"
import * as React from "react"

/**
 * @file Popover — port từ shadcn/ui, ĐÃ CHỈNH cho design system của project.
 *
 * Vì sao không dùng nguyên bản shadcn: bản gốc dựa trên bộ token riêng của nó
 * (`--popover`, `--popover-foreground`, `--foreground`) mà project này KHÔNG
 * khai báo. Design system ở `index.css` dùng namespace `--color-*`
 * (`--color-surface`, `--color-text`, `--color-border`). Trong Tailwind v4,
 * utility `bg-popover` chỉ được sinh khi có `@theme { --color-popover: ... }`
 * — thiếu token thì class không tồn tại → popover trong suốt, chữ vô màu.
 *
 * Đã xử lý ở `index.css`:
 *  - Khai alias `--color-popover` / `--color-popover-foreground` / `--color-ring`
 *    trong `@theme` → ánh xạ sang design system của project.
 *  - Import plugin `tw-animate-css` → sinh `animate-in`, `fade-in-0`,
 *    `zoom-in-95`, `slide-in-from-*` (trước đó mọi class animation của
 *    shadcn đều là class không tồn tại → animation im lặng).
 *
 * @example
 *   <Popover>
 *     <PopoverTrigger asChild><button>Chi tiết</button></PopoverTrigger>
 *     <PopoverContent align="start" className="w-80">…</PopoverContent>
 *   </Popover>
 */
function Popover({
  ...props
}) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />
}

function PopoverTrigger({
  ...props
}) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />
}

function PopoverContent({
  className,
  align = "center",
  sideOffset = 4,
  ...props
}) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "z-50 flex w-72 origin-(--radix-popover-content-transform-origin) flex-col gap-2.5 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-lg ring-1 ring-border outline-hidden duration-100 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}

function PopoverAnchor({
  ...props
}) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />
}

function PopoverHeader({
  className,
  ...props
}) {
  return (
    <div
      data-slot="popover-header"
      className={cn("flex flex-col gap-0.5 text-sm", className)}
      {...props}
    />
  )
}

function PopoverTitle({
  className,
  ...props
}) {
  return (
    <div
      data-slot="popover-title"
      className={cn("font-medium", className)}
      {...props}
    />
  )
}

function PopoverDescription({
  className,
  ...props
}) {
  return (
    <p
      data-slot="popover-description"
      className={cn("text-[var(--color-muted)]", className)}
      {...props}
    />
  )
}

export {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
}
