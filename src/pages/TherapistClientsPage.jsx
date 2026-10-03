import { Card, CardContent } from '@/components/ui'

/**
 * @file TherapistClientsPage — list of clients.
 */
export function TherapistClientsPage() {
  const clients = [
    { id: 1, name: 'Nguyễn Văn A', phq9: 14, lastSession: '2026-10-02' },
    { id: 2, name: 'Trần Thị B', phq9: 8, lastSession: '2026-10-01' },
    { id: 3, name: 'Lê Văn C', phq9: 18, lastSession: '2026-09-30' },
  ]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Khách hàng của tôi</h1>
      <div className="space-y-2">
        {clients.map((c) => (
          <Card key={c.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <h3 className="font-semibold">{c.name}</h3>
                <p className="text-sm text-[var(--color-muted)]">PHQ-9: {c.phq9} · Phiên cuối: {c.lastSession}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}