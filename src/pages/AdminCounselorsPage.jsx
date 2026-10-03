import { Badge, Button, Card, CardContent } from '@/components/ui'

/**
 * @file AdminCounselorsPage — approval queue.
 */
export function AdminCounselorsPage() {
  const pending = [
    { id: 1, name: 'Nguyễn Mới Tốt Nghiệp', specialty: 'CBT', applied: '2026-10-01' },
  ]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Duyệt tham vấn viên</h1>
      <div className="space-y-2">
        {pending.map((p) => (
          <Card key={p.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <h3 className="font-semibold">{p.name}</h3>
                <p className="text-sm text-[var(--color-muted)]">{p.specialty} · {p.applied}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="brand" size="sm">Duyệt</Button>
                <Button variant="outline" size="sm">Từ chối</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}