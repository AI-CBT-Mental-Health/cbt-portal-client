import { Search, ShieldAlert } from 'lucide-react'
import { useState } from 'react'

import {
  Badge,
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialTabBar,
  Input,
} from '@/components/ui'
import { cn } from '@/lib/utils'

const USERS = [
  { id: 1, name: 'Nguyễn Văn A', email: 'a@cbt.vn', role: 'client', status: 'active', phq9: 12, hardBlock: false },
  { id: 2, name: 'Trần Thị B', email: 'b@cbt.vn', role: 'therapist', status: 'active', phq9: null, hardBlock: false },
  { id: 3, name: 'Lê Văn C', email: 'c@cbt.vn', role: 'client', status: 'active', phq9: 16, hardBlock: true },
  { id: 4, name: 'Phạm K.D', email: 'd@cbt.vn', role: 'client', status: 'active', phq9: 7, hardBlock: false },
  { id: 5, name: 'Hoàng T.E', email: 'e@cbt.vn', role: 'therapist', status: 'pending', phq9: null, hardBlock: false },
  { id: 6, name: 'Đỗ V.F', email: 'f@cbt.vn', role: 'supervisor', status: 'active', phq9: null, hardBlock: false },
  { id: 7, name: 'Bùi T.G', email: 'g@cbt.vn', role: 'admin', status: 'active', phq9: null, hardBlock: false },
]

const ROLE_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'client', label: 'Clients' },
  { id: 'therapist', label: 'Therapists' },
  { id: 'supervisor', label: 'Supervisors' },
  { id: 'highrisk', label: 'PHQ-9≥10' },
  { id: 'hardblock', label: 'Hard-block' },
]

const ROLE_LABELS = {
  client: 'client',
  therapist: 'therapist',
  supervisor: 'supervisor',
  admin: 'admin',
}

/**
 * @file AdminUsersPage — editorial redesign (Phase 5B).
 *
 * Thay đổi:
 *  - cbt-section-heading → EditorialHero.
 *  - Filters trong Card → EditorialTabBar underline + search hairline.
 *  - Row trong Card + cbt-avatar-ring → EditorialRow divide-y.
 *  - Badge row align right → 1 col phải với Badge pill stack (editorial restraint).
 *  - Hard-block callout đỏ bg-red-50 → EditorialCallout tone="rose".
 */
export function AdminUsersPage() {
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')

  const filtered = USERS.filter((u) => {
    if (tab === 'hardblock' && !u.hardBlock) return false
    if (tab === 'highrisk' && (u.phq9 == null || u.phq9 < 10)) return false
    if (tab !== 'all' && tab !== 'hardblock' && tab !== 'highrisk' && u.role !== tab)
      return false
    if (search && !u.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const hardBlockCount = filtered.filter((u) => u.hardBlock).length

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Một."
        title="Người dùng"
        em="hệ thống"
        description="Quản lý tài khoản client, therapist, supervisor và admin. Lọc theo role hoặc PHQ-9."
      />

      {tab === 'hardblock' && hardBlockCount > 0 && (
        <EditorialCallout
          tone="rose"
          label="Cần hỗ trợ ngay"
          message={`${hardBlockCount} clients đang trong tình trạng hard-block (PHQ-9 Q9≥1 hoặc tổng ≥15).`}
        />
      )}

      {/* Tab + search */}
      <EditorialSection eyebrow="Hai." title="Bộ lọc" animationDelay={120}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <EditorialTabBar
            tabs={ROLE_TABS}
            active={tab}
            onChange={setTab}
          />
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Tìm theo tên..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 pl-10 text-[13px]"
            />
          </div>
        </div>
      </EditorialSection>

      {/* Users list */}
      <EditorialSection
        eyebrow="Ba."
        title="Danh sách"
        meta={`${filtered.length} / ${USERS.length}`}
        animationDelay={220}
      >
        {filtered.length === 0 ? (
          <EditorialEmpty
            eyebrow="Trống."
            message="Không có người dùng nào khớp bộ lọc."
          />
        ) : (
          <EditorialRowList stagger={240} increment={50}>
            {filtered.map((u) => (
              <EditorialRow
                key={u.id}
                className={cn(u.hardBlock && 'bg-rose-50/40')}
              >
                <div className="flex items-center gap-4">
                  {/* Avatar (editorial ring vs severity) */}
                  <div
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-medium text-white',
                      u.hardBlock ? 'bg-rose-500' : 'bg-slate-900',
                    )}
                  >
                    {u.name.charAt(0)}
                  </div>

                  {/* Name + email */}
                  <div className="min-w-0 flex-1">
                    <div
                      className="truncate text-[15px] font-medium text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {u.name}
                    </div>
                    <div className="text-[11px] text-slate-500">{u.email}</div>
                  </div>

                  {/* PHQ-9 */}
                  {u.phq9 != null && (
                    <div className="hidden text-right sm:block">
                      <span
                        className="text-[18px] font-medium tabular-nums"
                        style={{
                          fontFamily: 'var(--font-serif)',
                          color: u.phq9 >= 15 ? '#ef4444' : u.phq9 >= 10 ? '#f59e0b' : '#0f172a',
                        }}
                      >
                        {u.phq9}
                      </span>
                      <div className="text-[10px] uppercase tracking-[0.14em] text-slate-400">
                        PHQ-9
                      </div>
                    </div>
                  )}

                  {/* Role + status + hard-block stack */}
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    {u.hardBlock && (
                      <Badge variant="high" className="text-[10px]">
                        <ShieldAlert className="mr-1 inline h-3 w-3" />
                        Hard-block
                      </Badge>
                    )}
                    <Badge variant="brand" className="text-[10px]">
                      {ROLE_LABELS[u.role] || u.role}
                    </Badge>
                    <Badge
                      variant={
                        u.status === 'active'
                          ? 'success'
                          : u.status === 'pending'
                            ? 'warning'
                            : 'high'
                      }
                      className="text-[10px]"
                    >
                      {u.status}
                    </Badge>
                  </div>
                </div>
              </EditorialRow>
            ))}
          </EditorialRowList>
        )}
      </EditorialSection>
    </div>
  )
}