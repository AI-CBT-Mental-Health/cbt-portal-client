import { Filter, Search, ShieldAlert } from 'lucide-react'
import { useState } from 'react'

import {
  Badge,
  Card,
  CardContent,
  Input,
  SectionHeading,
} from '@/components/ui'

const USERS = [
  {
    id: 1,
    name: 'Nguyễn Văn A',
    email: 'a@cbt.vn',
    role: 'client',
    status: 'active',
    phq9: 12,
    hardBlock: false,
  },
  {
    id: 2,
    name: 'Trần Thị B',
    email: 'b@cbt.vn',
    role: 'therapist',
    status: 'active',
    phq9: null,
    hardBlock: false,
  },
  {
    id: 3,
    name: 'Lê Văn C',
    email: 'c@cbt.vn',
    role: 'client',
    status: 'active',
    phq9: 16,
    hardBlock: true,
  },
  {
    id: 4,
    name: 'Phạm K.D',
    email: 'd@cbt.vn',
    role: 'client',
    status: 'active',
    phq9: 7,
    hardBlock: false,
  },
  {
    id: 5,
    name: 'Hoàng T.E',
    email: 'e@cbt.vn',
    role: 'therapist',
    status: 'pending',
    phq9: null,
    hardBlock: false,
  },
  {
    id: 6,
    name: 'Đỗ V.F',
    email: 'f@cbt.vn',
    role: 'supervisor',
    status: 'active',
    phq9: null,
    hardBlock: false,
  },
  {
    id: 7,
    name: 'Bùi T.G',
    email: 'g@cbt.vn',
    role: 'admin',
    status: 'active',
    phq9: null,
    hardBlock: false,
  },
]

/**
 * @file AdminUsersPage — users table với PHQ-9 / hard-block filters.
 */
export function AdminUsersPage() {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  const filtered = USERS.filter((u) => {
    if (filter === 'hardblock' && !u.hardBlock) return false
    if (filter === 'highrisk' && (u.phq9 == null || u.phq9 < 10)) return false
    if (filter !== 'all' && filter !== 'hardblock' && filter !== 'highrisk' && u.role !== filter)
      return false
    if (search && !u.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Quản trị</h6>
        <h4>Người dùng <em>hệ thống</em></h4>
        <p>Quản lý tài khoản client, therapist, supervisor và admin.</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
              <Input
                placeholder="Tìm theo tên..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-1">
              <Filter className="h-4 w-4 text-[var(--color-muted)]" />
              {[
                ['all', 'Tất cả'],
                ['client', 'Clients'],
                ['therapist', 'Therapists'],
                ['supervisor', 'Supervisors'],
                ['highrisk', 'PHQ-9≥10'],
                ['hardblock', 'Hard-block'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`cbt-filter-pill ${filter === key ? 'active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filter === 'hardblock' && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <ShieldAlert className="h-4 w-4" />
              {filtered.length} clients đang trong tình trạng hard-block (PHQ-9 Q9≥1 hoặc tổng ≥15).
              Họ cần support ngay.
            </div>
          )}

          <div className="cbt-stagger space-y-2">
            {filtered.map((u) => (
              <div
                key={u.id}
                className={`group flex items-center justify-between rounded-lg border p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm ${
                  u.hardBlock
                    ? 'border-red-300 bg-red-50/40'
                    : 'border-[var(--color-border)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="cbt-avatar-ring h-10 w-10">
                    <div
                      className={`flex h-full w-full items-center justify-center rounded-full text-sm font-bold text-white ${
                        u.hardBlock ? 'bg-red-500' : 'bg-eduwell'
                      }`}
                    >
                      {u.name.charAt(0)}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold">{u.name}</h3>
                    <p className="text-xs text-[var(--color-muted)]">{u.email}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {u.phq9 != null && (
                    <Badge variant={u.phq9 >= 15 ? 'high' : u.phq9 >= 10 ? 'warning' : 'info'}>
                      PHQ-9: {u.phq9}
                    </Badge>
                  )}
                  {u.hardBlock && (
                    <Badge variant="high">
                      <ShieldAlert className="mr-1 inline h-3 w-3" />
                      Hard-block
                    </Badge>
                  )}
                  <Badge variant="brand">{u.role}</Badge>
                  <Badge
                    variant={
                      u.status === 'active'
                        ? 'success'
                        : u.status === 'pending'
                          ? 'warning'
                          : 'high'
                    }
                  >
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