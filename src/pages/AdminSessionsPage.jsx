import { Activity, MessageSquare, Search, TrendingDown, TrendingUp, Video } from 'lucide-react'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { formatDateTime } from '@/core/format'
import { useAdminSessionStats } from '@/features/admin/data/useAdminSessionStats'
import { ListPagination } from '@/features/list-view/ui/ListPagination'

/** Mapping trang thai -> nhan hien thi + variant Badge (editorial restraint). */
const statusMeta = {
  completed: { label: 'Hoàn thành', variant: 'success' },
  proposed: { label: 'Đề xuất', variant: 'info' },
  scheduled: { label: 'Đã lên lịch', variant: 'brand' },
  cancelled: { label: 'Đã huỷ', variant: 'destructive' },
  'no-show': { label: 'Vắng mặt', variant: 'warning' },
}

/** Filter option cho dropdown "Trạng thái" (filter row). */
const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'Tất cả trạng thái' },
  ...Object.entries(statusMeta).map(([value, meta]) => ({ value, label: meta.label })),
]

/** Filter option cho dropdown "Curriculum" (filter row). */
const CURRICULUM_FILTER_OPTIONS = [
  { value: 'all', label: 'Tất cả chương trình' },
  { value: 'CBT Trầm cảm', label: 'CBT Trầm cảm' },
  { value: 'CBT Lo âu', label: 'CBT Lo âu' },
  { value: 'CBT Panic/PTSD', label: 'CBT Panic/PTSD' },
]

/**
 * @file AdminSessionsPage — editorial redesign (Phase 5B) + real data (Phase 6).
 *
 * Truoc day 6 phien ghi cung trong component — admin chi nhin thay mot phan
 * nho hoat dong phong kham. Phase 6 doi sang goi `GET /admin/sessions/stats`
 * (TanStack Query) de lay KPI 30 ngay + 100 phien moi nhat.
 *
 * Thay đổi:
 *  - Xoa SESSION_KPIS + SESSIONS cung; thay bang `useAdminSessionStats`.
 *  - Bo unused imports (`TrendingUp/Down` chi dung o mock KPI cu).
 *  - Bo unused import `cn` (khong dung trong editorial style moi).
 *  - 4 ô cbt-stat-card + Counter → 4 EditorialStat.
 *  - Filters Card → editorial filter row (hairline Input + shadcn Select).
 *  - Table với bg-brand-50/50 → EditorialRowList divide-y.
 *  - Thời gian 2-line → 1-line tabular-nums.
 */
export function AdminSessionsPage() {
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterCurriculum, setFilterCurriculum] = useState('all')

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const { data, isLoading, isFetching } = useAdminSessionStats({
    page,
    limit: pageSize,
    search: search.trim() || undefined,
    status: filterStatus === 'all' ? undefined : filterStatus,
    courseTitle: filterCurriculum === 'all' ? undefined : filterCurriculum,
  })
  const kpis = data?.kpis ?? {
    totalMonth: 0,
    completed: 0,
    completionRatePct: 0,
    phq9ImprovementPct: 0,
  }
  const sessions = data?.sessions ?? []

  const filtered = sessions

  const stats = [
    { value: kpis.totalMonth, caption: 'Tổng phiên tháng', Icon: MessageSquare, severity: null },
    { value: kpis.completed, caption: 'Phiên hoàn thành', Icon: Activity, severity: null },
    {
      value: kpis.completionRatePct,
      caption: 'Tỷ lệ hoàn thành',
      suffix: '%',
      Icon: TrendingUp,
      severity: null,
    },
    {
      value: kpis.phq9ImprovementPct,
      caption: 'PHQ-9 cải thiện',
      suffix: '%',
      Icon: TrendingDown,
      severity: null,
    },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        title="Phiên trị"
        em="liệu"
        description="Tổng quan tất cả phiên trị liệu với filter lâm sàng theo trạng thái và chương trình điều trị."
      />

      {/* KPIs */}
      <EditorialSection title="Chỉ số tổng quan" animationDelay={120}>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((k) => {
            const Icon = k.Icon
            return (
              <div
                key={k.caption}
                className="ed-rise text-center"
                style={{ animationDelay: '140ms' }}
              >
                <Icon className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
                <div className="mt-3">
                  <EditorialStat
                    value={isLoading ? null : k.value}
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
      <EditorialSection title="Bộ lọc" divider={false} animationDelay={220}>
        <div className="flex flex-wrap items-end gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Tìm KH hoặc TVV..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="h-9 pl-10 text-[13px]"
            />
          </div>
          <div className="min-w-[160px]">
            <Select
              value={filterStatus}
              onValueChange={(value) => {
                setFilterStatus(value)
                setPage(1)
              }}
            >
              <SelectTrigger aria-label="Trạng thái" className="h-9 text-[13px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTER_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[200px]">
            <Select
              value={filterCurriculum}
              onValueChange={(value) => {
                setFilterCurriculum(value)
                setPage(1)
              }}
            >
              <SelectTrigger aria-label="Chương trình điều trị" className="h-9 text-[13px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRICULUM_FILTER_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Badge variant="info" className="shrink-0 px-3 py-1.5 text-[12px]">
            {filtered.length} kết quả
          </Badge>
        </div>
      </EditorialSection>

      {/* Sessions list */}
      <EditorialSection
        title="Danh sách phiên"
        meta={`${filtered.length} / ${sessions.length}`}
        animationDelay={320}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy danh sách phiên." />
        ) : filtered.length === 0 ? (
          <EditorialEmpty eyebrow="Trống." message="Không có phiên nào khớp bộ lọc." />
        ) : (
          <EditorialRowList stagger={340} increment={50} scroll="Danh sách phiên">
            {filtered.map((s) => {
              const meta = statusMeta[s.status] ?? statusMeta.scheduled
              return (
                <EditorialRow key={s.id}>
                  <div className="flex items-center gap-4">
                    {/* Time */}
                    <div className="hidden w-32 shrink-0 text-[12px] tabular-nums text-slate-500 sm:block">
                      {s.scheduledAt ? formatDateTime(s.scheduledAt) : '—'}
                    </div>

                    {/* Client + counselor */}
                    <div className="min-w-0 w-40 shrink-0">
                      <div className="truncate text-[14px] font-medium text-slate-900">
                        {s.clientName ?? '—'}
                      </div>
                      <div className="truncate text-[11px] text-slate-500">
                        {s.counselorName ?? '—'}
                      </div>
                    </div>

                    {/* Curriculum */}
                    <div className="hidden md:block">
                      <Badge variant="info" className="text-[11px]">
                        {s.courseTitle ?? '—'}
                      </Badge>
                    </div>

                    {/* Session number */}
                    <div className="hidden w-12 text-center sm:block">
                      <Badge variant="brand" className="text-[11px]">
                        #{s.sessionNumber ?? '—'}
                      </Badge>
                    </div>

                    {/* Type */}
                    <div className="hidden w-20 text-center sm:block">
                      <Badge variant="brand" className="text-[11px]">
                        <Video className="mr-1 inline h-3 w-3" />
                        {s.type}
                      </Badge>
                    </div>

                    {/* Status */}
                    <div className="ml-auto shrink-0">
                      <Badge variant={meta.variant} className="text-[11px]">
                        {meta.label}
                      </Badge>
                    </div>
                  </div>
                </EditorialRow>
              )
            })}
          </EditorialRowList>
        )}
        <ListPagination
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          page={page}
          total={data?.total ?? sessions.length}
          onPageChange={setPage}
          isFetching={isFetching}
        />
      </EditorialSection>
    </div>
  )
}
