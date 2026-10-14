import {
  Activity,
  MessageSquare,
  Search,
  TrendingDown,
  TrendingUp,
  Video,
} from 'lucide-react'
import { useState } from 'react'

import {
  Badge,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
  Input,
  NativeSelect,
} from '@/components/ui'
import { formatDateTime } from '@/core/format'

const SESSION_KPIS = [
  { value: 2580, caption: 'Tổng phiên tháng', Icon: MessageSquare, severity: null },
  { value: 2374, caption: 'Phiên hoàn thành', Icon: Activity, severity: null },
  { value: 92, caption: 'Tỷ lệ hoàn thành', suffix: '%', Icon: TrendingUp, severity: null },
  { value: 42, caption: 'PHQ-9 cải thiện', suffix: '%', Icon: TrendingDown, severity: null },
]

const SESSIONS = [
  { id: 's-1', time: '2026-10-04T09:00:00', client: 'Nguyễn Văn A', counselor: 'TS. Trần Thanh Hà', type: 'chat', curriculum: 'CBT Trầm cảm', sessionNumber: 3, status: 'completed' },
  { id: 's-2', time: '2026-10-04T10:30:00', client: 'Trần Thị B', counselor: 'ThS. Phạm Quốc Đạt', type: 'chat', curriculum: 'CBT Lo âu', sessionNumber: 5, status: 'completed' },
  { id: 's-3', time: '2026-10-04T14:00:00', client: 'Lê Văn C', counselor: 'TS. Lê Thị Mai Anh', type: 'chat', curriculum: 'CBT Trầm cảm', sessionNumber: 2, status: 'in_progress' },
  { id: 's-4', time: '2026-10-04T15:30:00', client: 'Phạm K.D', counselor: 'TS. Hoàng Văn Nam', type: 'chat', curriculum: 'CBT Panic/PTSD', sessionNumber: 7, status: 'scheduled' },
  { id: 's-5', time: '2026-10-04T16:00:00', client: 'Hoàng Thị E', counselor: 'ThS. Nguyễn Minh Khoa', type: 'chat', curriculum: 'CBT Lo âu', sessionNumber: 4, status: 'scheduled' },
  { id: 's-6', time: '2026-10-03T09:00:00', client: 'Võ Văn F', counselor: 'TS. Trần Thanh Hà', type: 'chat', curriculum: 'CBT Trầm cảm', sessionNumber: 1, status: 'cancelled' },
]

const statusMeta = {
  completed: { label: 'Hoàn thành', variant: 'success' },
  in_progress: { label: 'Đang diễn ra', variant: 'info' },
  scheduled: { label: 'Đã lên lịch', variant: 'brand' },
  cancelled: { label: 'Đã hủy', variant: 'destructive' },
}

/**
 * @file AdminSessionsPage — editorial redesign (Phase 5B).
 *
 * Thay đổi:
 *  - cbt-section-heading → EditorialHero.
 *  - 4 ô cbt-stat-card + Counter → 4 EditorialStat.
 *  - Filters Card → editorial filter row (hairline Input + NativeSelect).
 *  - Table với bg-brand-50/50 → EditorialRowList divide-y.
 *  - Thời gian 2-line → 1-line tabular-nums.
 */
export function AdminSessionsPage() {
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterCurriculum, setFilterCurriculum] = useState('all')

  const filtered = SESSIONS.filter((s) => {
    if (search && !s.client.toLowerCase().includes(search.toLowerCase()) && !s.counselor.toLowerCase().includes(search.toLowerCase())) return false
    if (filterStatus !== 'all' && s.status !== filterStatus) return false
    if (filterCurriculum !== 'all' && s.curriculum !== filterCurriculum) return false
    return true
  })

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Một."
        title="Phiên trị"
        em="liệu"
        description="Tổng quan tất cả phiên trị liệu với filter lâm sàng theo trạng thái và curriculum."
      />

      {/* KPIs */}
      <EditorialSection eyebrow="Hai." title="Chỉ số tổng quan" animationDelay={120}>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {SESSION_KPIS.map((k) => {
            const Icon = k.Icon
            return (
              <div key={k.caption} className="ed-rise text-center" style={{ animationDelay: '140ms' }}>
                <Icon className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
                <div className="mt-3">
                  <EditorialStat
                    value={k.value}
                    caption={k.caption}
                    suffix={k.suffix}
                    severity={k.severity}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </EditorialSection>

      {/* Filters */}
      <EditorialSection eyebrow="Ba." title="Bộ lọc" animationDelay={220}>
        <div className="flex flex-wrap items-end gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Tìm KH hoặc TVV..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 pl-10 text-[13px]"
            />
          </div>
          <div className="min-w-[160px]">
            <NativeSelect
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              aria-label="Trạng thái"
              className="h-9 text-[13px]"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="completed">Hoàn thành</option>
              <option value="in_progress">Đang diễn ra</option>
              <option value="scheduled">Đã lên lịch</option>
              <option value="cancelled">Đã hủy</option>
            </NativeSelect>
          </div>
          <div className="min-w-[200px]">
            <NativeSelect
              value={filterCurriculum}
              onChange={(e) => setFilterCurriculum(e.target.value)}
              aria-label="Curriculum"
              className="h-9 text-[13px]"
            >
              <option value="all">Tất cả curriculum</option>
              <option value="CBT Trầm cảm">CBT Trầm cảm</option>
              <option value="CBT Lo âu">CBT Lo âu</option>
              <option value="CBT Panic/PTSD">CBT Panic/PTSD</option>
            </NativeSelect>
          </div>
          <Badge variant="info" className="shrink-0 px-3 py-1.5 text-[12px]">
            {filtered.length} kết quả
          </Badge>
        </div>
      </EditorialSection>

      {/* Sessions list */}
      <EditorialSection
        eyebrow="Bốn."
        title="Danh sách phiên"
        meta={`${filtered.length} / ${SESSIONS.length}`}
        animationDelay={320}
      >
        {filtered.length === 0 ? (
          <EditorialEmpty
            eyebrow="Trống."
            message="Không có phiên nào khớp bộ lọc."
          />
        ) : (
          <EditorialRowList stagger={340} increment={50}>
            {filtered.map((s) => {
              const meta = statusMeta[s.status]
              return (
                <EditorialRow key={s.id}>
                  <div className="flex items-center gap-4">
                    {/* Time */}
                    <div className="hidden w-32 shrink-0 text-[12px] tabular-nums text-slate-500 sm:block">
                      {formatDateTime(s.time)}
                    </div>

                    {/* Client + counselor */}
                    <div className="min-w-0 w-40 shrink-0">
                      <div
                        className="truncate text-[14px] font-medium text-slate-900"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {s.client}
                      </div>
                      <div className="truncate text-[11px] text-slate-500">{s.counselor}</div>
                    </div>

                    {/* Curriculum */}
                    <div className="hidden md:block">
                      <Badge variant="info" className="text-[10px]">
                        {s.curriculum}
                      </Badge>
                    </div>

                    {/* Session number */}
                    <div className="hidden w-12 text-center sm:block">
                      <Badge variant="brand" className="text-[10px]">
                        #{s.sessionNumber}
                      </Badge>
                    </div>

                    {/* Type */}
                    <div className="hidden w-20 text-center sm:block">
                      <Badge variant="brand" className="text-[10px]">
                        <Video className="mr-1 inline h-3 w-3" />
                        {s.type}
                      </Badge>
                    </div>

                    {/* Status */}
                    <div className="ml-auto shrink-0">
                      <Badge variant={meta.variant} className="text-[10px]">
                        {meta.label}
                      </Badge>
                    </div>
                  </div>
                </EditorialRow>
              )
            })}
          </EditorialRowList>
        )}
      </EditorialSection>
    </div>
  )
}