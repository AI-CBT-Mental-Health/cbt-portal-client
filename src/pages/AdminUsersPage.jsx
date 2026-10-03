import { Search } from 'lucide-react'

import {
  Badge,
  Card,
  CardContent,
  Input,
  SectionHeading,
} from '@/components/ui'

const USERS = [
  { id: 1, name: 'Nguyễn Văn A', email: 'a@cbt.vn', role: 'client', status: 'active' },
  { id: 2, name: 'Trần Thị B', email: 'b@cbt.vn', role: 'therapist', status: 'active' },
  { id: 3, name: 'Lê Văn C', email: 'c@cbt.vn', role: 'client', status: 'suspended' },
  { id: 4, name: 'Phạm K.D', email: 'd@cbt.vn', role: 'client', status: 'active' },
  { id: 5, name: 'Hoàng T.E', email: 'e@cbt.vn', role: 'therapist', status: 'pending' },
]

/**
 * @file AdminUsersPage — users table với design soul.
 */
export function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Quản trị</h6>
        <h4>Người dùng <em>hệ thống</em></h4>
        <p>Quản lý tài khoản client, therapist, supervisor và admin.</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
              <Input placeholder="Tìm theo tên, email..." className="pl-10" />
            </div>
            <Badge variant="brand">{USERS.length} users</Badge>
          </div>

          <div className="cbt-stagger space-y-2">
            {USERS.map((u) => (
              <div
                key={u.id}
                className="group flex items-center justify-between rounded-lg border border-[var(--color-border)] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="cbt-avatar-ring h-10 w-10">
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-eduwell text-sm font-bold text-white">
                      {u.name.charAt(0)}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold">{u.name}</h3>
                    <p className="text-xs text-[var(--color-muted)]">{u.email}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Badge variant="brand">{u.role}</Badge>
                  <Badge variant={u.status === 'active' ? 'success' : u.status === 'pending' ? 'warning' : 'high'}>
                    {u.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
