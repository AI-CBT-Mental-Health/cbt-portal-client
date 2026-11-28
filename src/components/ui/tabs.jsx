import * as TabsPrimitive from '@radix-ui/react-tabs'
import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * @file Tabs primitive — shadcn-style API.
 */

const Tabs = TabsPrimitive.Root

const TabsList = forwardRef(function TabsList({ className, ...props }, ref) {
  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(
        'inline-flex min-h-12 max-w-full items-center justify-start gap-6 overflow-x-auto',
        'border-b border-[var(--color-border)] bg-transparent text-[var(--color-muted)]',
        className,
      )}
      {...props}
    />
  )
})

const TabsTrigger = forwardRef(function TabsTrigger(
  { className, ...props },
  ref,
) {
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        'inline-flex min-h-12 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border-b-3 border-transparent',
        'px-1 py-3 text-sm font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2',
        'focus-visible:ring-[var(--color-brand-500)] focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        'data-[state=active]:border-[var(--color-brand-700)] data-[state=active]:text-[var(--color-brand-700)]',
        'data-[state=active]:font-semibold',
        'hover:text-[var(--color-text)]',
        className,
      )}
      {...props}
    />
  )
})

const TabsContent = forwardRef(function TabsContent(
  { className, ...props },
  ref,
) {
  return (
    <TabsPrimitive.Content
      ref={ref}
      className={cn(
        'mt-4 focus-visible:outline-none',
        'data-[state=active]:animate-in data-[state=active]:fade-in-0',
        className,
      )}
      {...props}
    />
  )
})

export { Tabs, TabsList, TabsTrigger, TabsContent }
