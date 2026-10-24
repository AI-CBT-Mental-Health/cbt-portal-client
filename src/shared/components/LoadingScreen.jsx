import { Loader2 } from 'lucide-react'

import { cn } from '@/lib/utils'

export function LoadingScreen({ className }) {
  return (
    <div
      className={cn(
        'flex min-h-[50vh] items-center justify-center gap-2 text-[var(--color-muted)]',
        className,
      )}
    >
      <Loader2 className="h-5 w-5 animate-spin" />
      <span>Đang tải...</span>
    </div>
  )
}
