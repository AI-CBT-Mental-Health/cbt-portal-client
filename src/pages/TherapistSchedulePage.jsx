import { SchedulePage } from '@/features/schedule/ui/SchedulePage'

/**
 * @file TherapistSchedulePage — Premium Calendar (delegate to features/schedule/ui/SchedulePage.jsx).
 *
 * Refactored from a basic Week/List view into a full-featured calendar with:
 * - Month/Week/Day/List views
 * - Drag-to-move sessions
 * - Click-to-edit modal
 * - Recurring rules
 * - Conflict detection
 * - ICS export
 */

export function TherapistSchedulePage() {
  return <SchedulePage />
}