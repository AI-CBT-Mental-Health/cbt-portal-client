import { useToastStore } from './toastStore'

import { cn } from '@/lib/utils'

/**
 * Container render toast. Đặt ở root của App.
 */
export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)

  if (!toasts.length) return null

  return (
    <div className="pointer-events-none fixed top-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn(
            'pointer-events-auto rounded-md border p-4 text-sm shadow-md',
            t.type === 'success' && 'border-green-500 bg-green-50 text-green-900',
            t.type === 'error' && 'border-red-500 bg-red-50 text-red-900',
            t.type === 'info' && 'bg-background text-foreground',
          )}
          onClick={() => dismiss(t.id)}
        >
          {t.message}
        </div>
      ))}
    </div>
  )
}
