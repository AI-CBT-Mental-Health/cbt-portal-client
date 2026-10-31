import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * @file Table primitive — shadcn API, Apple-style grouped surface.
 *
 * The wrapper is the white rounded surface (same as `cbt-surface`); rows are
 * separated by hairlines, the header is a quiet caption row (no fill), and a
 * row highlights on press so clickable rows feel like iOS list cells.
 *
 * @example
 *   <Table>
 *     <TableHeader><TableRow><TableHead>Tên</TableHead></TableRow></TableHeader>
 *     <TableBody><TableRow><TableCell>An</TableCell></TableRow></TableBody>
 *   </Table>
 */
const Table = forwardRef(function Table({ className, containerClassName, ...props }, ref) {
  return (
    <div
      data-slot="table-container"
      className={cn(
        'relative w-full overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-900/[0.06]',
        containerClassName,
      )}
    >
      <table
        ref={ref}
        data-slot="table"
        className={cn('w-full caption-bottom text-sm', className)}
        {...props}
      />
    </div>
  )
})

const TableHeader = forwardRef(function TableHeader({ className, ...props }, ref) {
  return (
    <thead
      ref={ref}
      data-slot="table-header"
      className={cn('[&_tr]:border-b [&_tr]:border-slate-900/[0.06]', className)}
      {...props}
    />
  )
})

const TableBody = forwardRef(function TableBody({ className, ...props }, ref) {
  return (
    <tbody
      ref={ref}
      data-slot="table-body"
      className={cn('[&_tr:last-child]:border-0', className)}
      {...props}
    />
  )
})

const TableFooter = forwardRef(function TableFooter({ className, ...props }, ref) {
  return (
    <tfoot
      ref={ref}
      data-slot="table-footer"
      className={cn('border-t border-slate-900/[0.06] font-medium', className)}
      {...props}
    />
  )
})

const TableRow = forwardRef(function TableRow({ className, ...props }, ref) {
  return (
    <tr
      ref={ref}
      data-slot="table-row"
      className={cn(
        'border-b border-slate-900/[0.06] transition-colors duration-150',
        'hover:bg-slate-900/[0.025] data-[state=selected]:bg-brand-50',
        className,
      )}
      {...props}
    />
  )
})

const TableHead = forwardRef(function TableHead({ className, ...props }, ref) {
  return (
    <th
      ref={ref}
      data-slot="table-head"
      className={cn(
        'h-10 whitespace-nowrap px-4 text-left align-middle text-xs font-semibold text-slate-500',
        className,
      )}
      {...props}
    />
  )
})

const TableCell = forwardRef(function TableCell({ className, ...props }, ref) {
  return (
    <td
      ref={ref}
      data-slot="table-cell"
      className={cn('px-4 py-3 align-middle text-slate-700', className)}
      {...props}
    />
  )
})

const TableCaption = forwardRef(function TableCaption({ className, ...props }, ref) {
  return (
    <caption
      ref={ref}
      data-slot="table-caption"
      className={cn('mt-3 text-xs text-slate-500', className)}
      {...props}
    />
  )
})

export { Table, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableCaption }
