/**
 * @file ConflictWarning — one callout per overlapping pair of sessions.
 *
 * Built on `EditorialCallout` (shadcn `Alert`). A short overlap is a warning
 * (amber); a long one is an error (rose). The action buttons live in the
 * callout's `action` slot so the message keeps the full width.
 */

import { ChevronRight, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { EditorialCallout } from '@/components/ui/editorial/EditorialCallout'
import { detectSeverity } from '@/features/schedule/domain/conflictDetector'

const TONE_BY_SEVERITY = { warning: 'amber', error: 'rose' }

export function ConflictWarning({ conflicts, onDismiss, onResolve }) {
  if (!conflicts?.length) return null

  return (
    <div className="space-y-2">
      {conflicts.map((c, i) => (
        <EditorialCallout
          key={`${c.sessionA.id}-${c.sessionB.id}`}
          tone={TONE_BY_SEVERITY[detectSeverity(c.overlapMin)] ?? 'amber'}
          label="Xung đột lịch"
          message={
            <>
              “{c.sessionA.title}” trùng với “{c.sessionB.title}” ({Math.round(c.overlapMin)} phút).
            </>
          }
          action={
            <div className="flex items-center gap-1">
              {onResolve && (
                <Button variant="tinted" size="sm" onClick={() => onResolve(c)}>
                  Xử lý
                  <ChevronRight />
                </Button>
              )}
              {onDismiss && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="rounded-full"
                  onClick={() => onDismiss(i)}
                  aria-label="Đóng cảnh báo"
                >
                  <X />
                </Button>
              )}
            </div>
          }
        />
      ))}
    </div>
  )
}
