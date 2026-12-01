import { Search, Shield, ShieldCheck } from 'lucide-react'
import { useState } from 'react'

import {
  Badge,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { severityLabel } from '@/core/format'
import { useCounselors } from '@/features/counselors/data/useCounselors'
import { ListPagination } from '@/features/list-view/ui/ListPagination'

const CRISIS_OPTIONS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'yes', label: 'Đủ năng lực xử lý khủng hoảng ✓' },
  { value: 'no', label: 'Chưa đủ năng lực xử lý khủng hoảng' },
]

const MAX_SEV_OPTIONS = [
  { value: 'all', label: 'Tất cả mức độ' },
  { value: 'mild', label: 'Nhẹ' },
  { value: 'moderate', label: 'Trung bình' },
  { value: 'moderately-severe', label: 'Trung bình nặng' },
  { value: 'severe', label: 'Nặng' },
]

/**
 * @file AdminCounselorsPage — editorial redesign (Phase 5B).
 *
 * Thay đổi:
 *  - cbt-section-heading → EditorialHero.
 *  - Filter trong Card → editorial filter row (shadcn Select + Input hairline).
 *  - Table bg-brand-50/50 + <tr><td> → EditorialRowList divide-y.
 *  - Avatar bg-eduwell + "Xem chi tiết" Button → severity dot + chevron-link.
 */
export function AdminCounselorsPage() {
  const [search, setSearch] = useState('')
  const [filterCrisis, setFilterCrisis] = useState('all')
  const [filterMaxSev, setFilterMaxSev] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const { data, isFetching } = useCounselors({
    page,
    limit: pageSize,
    search: search.trim() || undefined,
    crisis: filterCrisis === 'all' ? undefined : filterCrisis,
    severity: filterMaxSev === 'all' ? undefined : filterMaxSev,
  })
  const counselors = data?.counselors || []
  const filtered = counselors

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        title="Tham vấn"
        em="viên"
        description="Quản lý tất cả TVV, filter theo tiêu chí lâm sàng (crisis competent, max severity, modalities)."
        cta={{ label: 'Mở triage cảnh báo', href: '/supervisor/threads' }}
      />

      {/* Filters */}
      <EditorialSection title="Bộ lọc" animationDelay={120} style={{ borderBottom: 'none' }}>
        <div className="flex flex-wrap items-end gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Tìm theo tên..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="h-9 pl-10 text-[13px]"
            />
          </div>
          <div className="min-w-[180px]">
            <Select
              value={filterCrisis}
              onValueChange={(value) => {
                setFilterCrisis(value)
                setPage(1)
              }}
            >
              <SelectTrigger aria-label="Năng lực xử lý khủng hoảng" className="h-9 text-[13px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CRISIS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[180px]">
            <Select
              value={filterMaxSev}
              onValueChange={(value) => {
                setFilterMaxSev(value)
                setPage(1)
              }}
            >
              <SelectTrigger aria-label="Mức độ tối đa" className="h-9 text-[13px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MAX_SEV_OPTIONS.map((o) => (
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

      {/* Counselors list */}
      <EditorialSection
        title="Danh sách tham vấn viên"
        meta={`${filtered.length} / ${counselors.length}`}
        animationDelay={220}
        className="border-b-0"
      >
        {filtered.length === 0 ? (
          <EditorialEmpty eyebrow="Trống." message="Không có TVV nào khớp bộ lọc hiện tại." />
        ) : (
          <EditorialRowList stagger={240} increment={50} scroll="Danh sách tham vấn viên">
            {filtered.map((c) => {
              const sevVariant =
                c.maxSeverity === 'severe'
                  ? 'destructive'
                  : c.maxSeverity === 'moderately-severe'
                    ? 'warning'
                    : 'info'
              return (
                <EditorialRow key={c.id} interactive>
                  <div className="flex items-center gap-4">
                    {/* Avatar ring (editorial) */}
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[15px] font-medium text-white">
                      {c.fullName?.charAt(0)}
                    </div>

                    {/* Name + title */}
                    <div className="min-w-0 w-44 shrink-0">
                      <div className="truncate text-[15px] font-medium text-slate-900">
                        {c.fullName}
                      </div>
                      <div className="text-[11px] text-slate-500">{c.title}</div>
                    </div>

                    {/* Specialty chips */}
                    <div className="hidden flex-1 min-w-0 md:block">
                      <div className="flex flex-wrap gap-1">
                        {c.specialty?.slice(0, 2).map((s) => (
                          <Badge key={s} variant="brand" className="text-[11px]">
                            {s}
                          </Badge>
                        ))}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {c.treatmentModalities?.slice(0, 3).map((m) => (
                          <Badge key={m} variant="info" className="text-[11px]">
                            {m}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Populations count */}
                    <div className="hidden w-20 text-right text-[12px] tabular-nums text-slate-500 lg:block">
                      {c.populationSuitability?.length || 0} nhóm
                    </div>

                    {/* Mức độ tối đa */}
                    <div className="hidden w-24 text-center sm:block">
                      <Badge variant={sevVariant} className="text-[11px]">
                        {severityLabel(c.maxSeverity)}
                      </Badge>
                    </div>

                    {/* Crisis icon */}
                    <div className="hidden w-8 text-center sm:block">
                      {c.crisisCompetent ? (
                        <ShieldCheck className="mx-auto h-5 w-5 text-emerald-600" />
                      ) : (
                        <Shield className="mx-auto h-5 w-5 text-slate-300" />
                      )}
                    </div>

                    {/* Chevron */}
                    <svg
                      className="h-3.5 w-3.5 shrink-0 text-slate-300"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <path d="M3 8h10M9 4l4 4-4 4" />
                    </svg>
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
          total={data?.total ?? 0}
          onPageChange={setPage}
          isFetching={isFetching}
        />
      </EditorialSection>
    </div>
  )
}
