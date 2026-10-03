import { Card, CardContent } from '@/components/ui'

/**
 * @file TherapistSchedulePage — schedule list.
 */
export function TherapistSchedulePage() {
  const sessions = [
    { id: 1, time: '2026-10-06T09:00', client: 'Nguyễn Văn A', type: 'Video call' },
    { id: 2, time: '2026-10-06T14:00', client: 'Trần Thị B', type: 'In-person' },
    { id: 3, time: '2026-10-07T10:30', client: 'Lê Văn C', type: 'Video call' },
  ]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Lịch của tôi</h1>
      <div className="space-y-2">
        {sessions.map((s) => (
          <Card key={s.id}>
            <CardContent className="p-4">
              <div className="font-semibold">{new Date(s.time).toLocaleString('vi-VN')}</div>
              <p className="text-sm text-[var(--color-muted)]">{s.client} · {s.type}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}