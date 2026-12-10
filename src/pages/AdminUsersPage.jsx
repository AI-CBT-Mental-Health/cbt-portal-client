import { Search, ShieldAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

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
import { useAdminUsers } from '@/features/admin/data/useAdminUsers'
import { ListPagination } from '@/features/list-view/ui/ListPagination'
import {
  SEVERITY,
  SEVERITY_RANK,
  clientSeverity,
  needsSafetyWatch,
} from '@/shared/constants/severity'
import { cn } from '@/lib/utils'

const ROLE_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'client', label: 'Bệnh nhân' },
  { id: 'therapist', label: 'Tham vấn viên' },
  { id: 'supervisor', label: 'Giám sát viên' },
  { id: 'highrisk', label: 'Cần chú ý' },
  { id: 'hardblock', label: 'Bị chặn' },
]

const ROLE_LABELS = {
  client: 'Bệnh nhân',
  therapist: 'Tham vấn viên',
  supervisor: 'Giám sát viên',
  admin: 'Quản trị viên',
}

/**
 * @file AdminUsersPage — danh sách người dùng kết nối API thật.
 *
 * Sau refactor:
 *  - Bỏ mock data 7 user cứng; data từ `GET /api/v1/admin/users` qua hook
 *    `useAdminUsers`.
 *  - Tab 'all' | 'client' | 'therapist' | 'supervisor' | 'admin' do BE lọc
 *    qua query `role`.  Tab 'highrisk' / 'hardblock' lọc client-side vì BE
 *    chưa expose filter riêng (xem `users.routes.ts`).
 *  - Search filter client-side theo `fullName` + `email` (case-insensitive).
 *  - Click row → navigate `/admin/users/:id` (Phase 5) — `AdminUserDetailPage`
 *    đọc chi tiết qua `GET /admin/users/:id`.
 *  - Design editorial giữ nguyên: EditorialHero + EditorialSection +
 *    EditorialRowList + EditorialCallout tone="rose" cho hard-block.
 */
export function AdminUsersPage() {
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  /**
   * Chi goi BE voi query `role` khi tab la role cu the (client/therapist/
   * supervisor/admin).  Tab 'all' / 'highrisk' / 'hardblock' de BE tra het,
   * loc client-side.
   */
  const roleFilter = ['client', 'therapist', 'supervisor', 'admin'].includes(tab) ? tab : undefined

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const { data, isLoading, isFetching } = useAdminUsers({
    limit: pageSize,
    role: roleFilter,
    search: search.trim() || undefined,
    risk: ['highrisk', 'hardblock'].includes(tab) ? tab : undefined,
    page,
  })
  const users = useMemo(() => data?.users || [], [data?.users])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return users.filter((u) => {
      if (tab === 'hardblock') {
        if (!u.hardBlock) return false
      } else if (tab === 'highrisk') {
        const rank = SEVERITY_RANK[clientSeverity(u)]
        if (rank === undefined || rank > SEVERITY_RANK[SEVERITY.MODERATE]) return false
      }
      // Tab 'client' / 'therapist' / 'supervisor' / 'admin' da duoc BE loc
      // qua query role — khong can check lai o client.
      if (
        needle &&
        !u.fullName.toLowerCase().includes(needle) &&
        !u.email?.toLowerCase().includes(needle)
      ) {
        return false
      }
      return true
    })
  }, [users, tab, search])

  const hardBlockCount = filtered.filter((u) => u.hardBlock).length

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        title="Người dùng"
        em="hệ thống"
        description="Quản lý tài khoản client, therapist, supervisor và admin. Lọc theo vai trò hoặc mức độ."
      />

      {tab === 'hardblock' && hardBlockCount > 0 && (
        <EditorialCallout
          tone="rose"
          label="Cần hỗ trợ ngay"
          message={`${hardBlockCount} bệnh nhân đang bị chặn do yếu tố an toàn.`}
        />
      )}

      {/* Tab + search */}
      <EditorialSection title="Bộ lọc" animationDelay={120}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <EditorialTabBar
            tabs={ROLE_TABS}
            active={tab}
            onChange={(next) => {
              setTab(next)
              setPage(1)
            }}
          />
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Tìm theo tên hoặc email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="h-9 pl-10 text-[13px]"
            />
          </div>
        </div>
      </EditorialSection>

      {/* Users list */}
      <EditorialSection
        title="Danh sách"
        meta={`${filtered.length} / ${users.length}`}
        animationDelay={220}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy danh sách người dùng." />
        ) : filtered.length === 0 ? (
          <EditorialEmpty eyebrow="Trống." message="Không có người dùng nào khớp bộ lọc." />
        ) : (
          <EditorialRowList stagger={240} increment={50} scroll="Danh sách">
            {filtered.map((u) => (
              <EditorialRow
                key={u.id}
                className={cn(
                  u.hardBlock && 'bg-rose-50/40',
                  'cursor-pointer transition hover:bg-slate-50',
                )}
                interactive
                onClick={() => navigate(`/admin/users/${encodeURIComponent(u.id)}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    navigate(`/admin/users/${encodeURIComponent(u.id)}`)
                  }
                }}
                aria-label={`Xem chi tiết ${u.fullName}`}
              >
                <div className="flex items-center gap-4">
                  {/* Avatar (editorial ring vs severity) */}
                  <div
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-medium text-white',
                      u.hardBlock ? 'bg-rose-500' : 'bg-slate-900',
                    )}
                  >
                    {u.fullName?.charAt(0) ?? '?'}
                  </div>

                  {/* Name + email */}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-medium text-slate-900">
                      {u.fullName}
                    </div>
                    <div className="text-[11px] text-slate-500">{u.email ?? '—'}</div>
                  </div>

                  {/* Mức độ */}
                  {u.severity != null && (
                    <div className="hidden text-right sm:block">
                      <span
                        className="text-[13px] font-medium"
                        style={{
                          color: needsSafetyWatch(u)
                            ? '#ef4444'
                            : clientSeverity(u) === SEVERITY.MODERATE
                              ? '#f59e0b'
                              : '#0f172a',
                        }}
                      >
                        {clientSeverity(u)}
                      </span>
                      <div className="text-[11px] text-slate-400">Mức độ</div>
                    </div>
                  )}

                  {/* Role + status + hard-block stack */}
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    {u.hardBlock && (
                      <Badge variant="high" className="text-[11px]">
                        <ShieldAlert className="mr-1 inline h-3 w-3" />
                        Bị chặn
                      </Badge>
                    )}
                    <Badge variant="brand" className="text-[11px]">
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
                      className="text-[11px]"
                    >
                      {u.status}
                    </Badge>
                  </div>
                </div>
              </EditorialRow>
            ))}
          </EditorialRowList>
        )}
        <ListPagination
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          page={page}
          total={data?.total ?? users.length}
          onPageChange={setPage}
          isFetching={isFetching}
        />
      </EditorialSection>
    </div>
  )
}
