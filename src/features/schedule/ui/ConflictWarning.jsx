/**
 * @file ConflictWarning — banner hiển thị khi phát hiện xung đột sessions.
 */

import { AlertTriangle, ChevronRight, X } from 'lucide-react'

import { Button } from '@/components/ui'
import { detectSeverity } from '@/features/schedule/domain/conflictDetector'
import { cn } from '@/lib/utils'

export function ConflictWarning({ conflicts, onDismiss, onResolve }) {
  if (!conflicts?.length) return null

  return (
    <div className="space-y-1.5">
      {conflicts.map((c, i) => {
        const severity = detectSeverity(c.overlapMin)
        const styles = {
          warning: 'border-amber-400 bg-amber-50 text-amber-900',
          error: 'border-red-400 bg-red-50 text-red-900',
        }
        return (
          <div
            key={i}
            className={cn(
              'flex items-start gap-2 rounded-md border-2 p-2 text-xs',
              styles[severity],
            )}
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1 min-w-0">
              <strong>⚠ Xung đột lịch:</strong> Buổi{' '}
              <em>"{c.sessionA.title}"</em> trùng với <em>"{c.sessionB.title}"</em>{' '}
              ({Math.round(c.overlapMin)} phút overlap).
            </div>
            <div className="flex items-center gap-1">
              {onResolve && (
                <Button variant="outline" size="sm" onClick={() => onResolve(c)}>
                  Xử lý
                  <ChevronRight className="ml-1 h-3 w-3" />
                </Button>
              )}
              {onDismiss && (
                <Button variant="ghost" size="icon" onClick={() => onDismiss(i)} aria-label="Đóng">
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}