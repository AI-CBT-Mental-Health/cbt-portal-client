import { Badge, Card, CardContent } from '@/components/ui'

/**
 * @file AdminUsersPage.
 */
export function AdminUsersPage() {
  const users = [
    { id: 1, name: 'Nguyễn Văn A', email: 'a@cbt.vn', role: 'client', status: 'active' },
    { id: 2, name: 'Trần Thị B', email: 'b@cbt.vn', role: 'therapist', status: 'active' },
    { id: 3, name: 'Lê Văn C', email: 'c@cbt.vn', role: 'client', status: 'suspended' },
  ]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Người dùng</h1>
      <div className="space-y-2">
        {users.map((u) => (
          <Card key={u.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <h3 className="font-semibold">{u.name}</h3>
                <p className="text-sm text-[var(--color-muted)]">{u.email}</p>
              </div>
              <div className="flex gap-2">
                <Badge variant="brand">{u.role}</Badge>
                <Badge variant={u.status === 'active' ? 'success' : 'danger'}>{u.status}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}