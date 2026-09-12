import dayjs from 'dayjs'

import { Badge } from '@/components/ui/badge'

/**
 * Header của 1 session.
 * @param {Object} props
 * @param {import('../../domain/session').Session} props.session
 */
export function SessionHeader({ session }) {
  return (
    <div className="mb-4 flex items-center justify-between border-b pb-3">
      <div>
        <div className="text-sm text-muted-foreground">Phiên tư vấn</div>
        <div className="font-mono text-xs">{session.id}</div>
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>Cập nhật: {dayjs(session.updatedAt).format('DD/MM/YYYY HH:mm')}</span>
        <Badge>{session.status}</Badge>
      </div>
    </div>
  )
}
