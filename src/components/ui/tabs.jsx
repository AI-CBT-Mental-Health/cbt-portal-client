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
        'inline-flex h-10 items-center justify-center rounded-md',
        'bg-[var(--color-surface-2)] p-1 text-[var(--color-muted)]',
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
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-sm',
        'px-3 py-1.5 text-sm font-medium transition-all',
        'focus-visible:outline-none focus-visible:ring-2',
        'focus-visible:ring-[var(--color-brand-500)] focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        'data-[state=active]:bg-[var(--color-surface)] data-[state=active]:text-[var(--color-brand-700)]',
        'data-[state=active]:shadow-sm',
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
