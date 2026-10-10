import { useState } from 'react'
import {
  Activity,
  Calendar,
  Filter,
  MessageSquare,
  Search,
  TrendingDown,
  TrendingUp,
  Video,
} from 'lucide-react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  Counter,
  Input,
  SectionHeading,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { formatDateTime } from '@/core/format'

const SESSION_KPIS = [
  { label: 'Tổng phiên tháng', value: 2580, icon: MessageSquare, color: 'text-brand-600' },
  { label: 'Phiên hoàn thành', value: 2374, icon: Activity, color: 'text-emerald-600' },
  { label: 'Tỷ lệ hoàn thành', value: 92, suffix: '%', icon: TrendingUp, color: 'text-amber-600' },
  { label: 'PHQ-9 cải thiện', value: 42, suffix: '%', icon: TrendingDown, color: 'text-emerald-600' },
]

const SESSIONS = [
  { id: 's-1', time: '2026-10-04T09:00:00', client: 'Nguyễn Văn A', counselor: 'TS. Trần Thanh Hà', type: 'video', curriculum: 'CBT Trầm cảm', sessionNumber: 3, status: 'completed' },
  { id: 's-2', time: '2026-10-04T10:30:00', client: 'Trần Thị B', counselor: 'ThS. Phạm Quốc Đạt', type: 'video', curriculum: 'CBT Lo âu', sessionNumber: 5, status: 'completed' },
  { id: 's-3', time: '2026-10-04T14:00:00', client: 'Lê Văn C', counselor: 'TS. Lê Thị Mai Anh', type: 'video', curriculum: 'CBT Trầm cảm', sessionNumber: 2, status: 'in_progress' },
  { id: 's-4', time: '2026-10-04T15:30:00', client: 'Phạm K.D', counselor: 'TS. Hoàng Văn Nam', type: 'video', curriculum: 'CBT Panic/PTSD', sessionNumber: 7, status: 'scheduled' },
  { id: 's-5', time: '2026-10-04T16:00:00', client: 'Hoàng Thị E', counselor: 'ThS. Nguyễn Minh Khoa', type: 'video', curriculum: 'CBT Lo âu', sessionNumber: 4, status: 'scheduled' },
  { id: 's-6', time: '2026-10-03T09:00:00', client: 'Võ Văn F', counselor: 'TS. Trần Thanh Hà', type: 'video', curriculum: 'CBT Trầm cảm', sessionNumber: 1, status: 'cancelled' },
]

const statusMeta = {
  completed: { label: 'Hoàn thành', variant: 'success' },
  in_progress: { label: 'Đang diễn ra', variant: 'info' },
  scheduled: { label: 'Đã lên lịch', variant: 'brand' },
  cancelled: { label: 'Đã hủy', variant: 'destructive' },
}

/**
 * @file AdminSessionsPage — clinical-grade sessions overview với filters.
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
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Vận hành</h6>
        <h4>Quản lý <em>phiên</em></h4>
        <p>Tổng quan tất cả phiên trị liệu với filter lâm sàng.</p>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {SESSION_KPIS.map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className="cbt-stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="cbt-stat-card-label">{k.label}</div>
                  <div className="cbt-stat-card-value mt-1">
                    <Counter target={k.value} duration={2000} suffix={k.suffix || ''} />
                  </div>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 ${k.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-end gap-2 p-3">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
              <Input
                placeholder="Tìm KH hoặc TVV..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="min-w-[160px]">
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger aria-label="Trạng thái">
                <SelectValue placeholder="Tất cả trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                <SelectItem value="completed">Hoàn thành</SelectItem>
                <SelectItem value="in_progress">Đang diễn ra</SelectItem>
                <SelectItem value="scheduled">Đã lên lịch</SelectItem>
                <SelectItem value="cancelled">Đã hủy</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[200px]">
            <Select value={filterCurriculum} onValueChange={setFilterCurriculum}>
              <SelectTrigger aria-label="Curriculum">
                <SelectValue placeholder="Tất cả curriculum" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả curriculum</SelectItem>
                <SelectItem value="CBT Trầm cảm">CBT Trầm cảm</SelectItem>
                <SelectItem value="CBT Lo âu">CBT Lo âu</SelectItem>
                <SelectItem value="CBT Panic/PTSD">CBT Panic/PTSD</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Sessions table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-brand-50/50">
                  <th className="p-3 text-left font-semibold">Thời gian</th>
                  <th className="p-3 text-left font-semibold">Thân chủ</th>
                  <th className="p-3 text-left font-semibold">TVV</th>
                  <th className="p-3 text-left font-semibold">Curriculum</th>
                  <th className="p-3 text-center font-semibold">Buổi</th>
                  <th className="p-3 text-center font-semibold">Hình thức</th>
                  <th className="p-3 text-center font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const meta = statusMeta[s.status]
                  return (
                    <tr key={s.id} className="border-b transition hover:bg-brand-50/30">
                      <td className="p-3">
                        <div className="text-xs">
                          <div className="font-semibold">{formatDateTime(s.time)}</div>
                        </div>
                      </td>
                      <td className="p-3 font-medium">{s.client}</td>
                      <td className="p-3 text-xs text-[var(--color-muted)]">{s.counselor}</td>
                      <td className="p-3">
                        <Badge variant="info">{s.curriculum}</Badge>
                      </td>
                      <td className="p-3 text-center">
                        <Badge variant="brand">{s.sessionNumber}</Badge>
                      </td>
                      <td className="p-3 text-center">
                        <Badge variant="brand">
                          <Video className="mr-1 inline h-3 w-3" />
                          {s.type}
                        </Badge>
                      </td>
                      <td className="p-3 text-center">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}