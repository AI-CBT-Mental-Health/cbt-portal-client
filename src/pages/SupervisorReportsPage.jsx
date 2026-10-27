import { CheckCircle2, Clock, TrendingDown, TrendingUp, Users } from 'lucide-react'

import {
  Badge,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
import { useSupervisorAnalytics } from '@/features/admin/data/useSupervisorAnalytics'

/** Màu sắt theo band PHQ-9 — editorial restraint, tone-on-tone nhạt dần.
 *  Cùng thứ tự với bucket BE trả về (minimal → severe). */
const PHQ9_BUCKET_COLORS = [
  'bg-emerald-500',
  'bg-lime-500',
  'bg-amber-500',
  'bg-orange-500',
  'bg-red-500',
]

/** Ngày trong tuần — thứ tự Monday → Sunday, label tiếng Việt T2 → CN. */
const WEEKDAY_ORDER = [
  { day: 'T2', label: 'T2' },
  { day: 'T3', label: 'T3' },
  { day: 'T4', label: 'T4' },
  { day: 'T5', label: 'T5' },
  { day: 'T6', label: 'T6' },
  { day: 'T7', label: 'T7' },
  { day: 'CN', label: 'CN' },
]

/**
 * @file SupervisorReportsPage — editorial redesign (Phase 5B).
 *
 * Thay đổi Phase 7: thay mock `WEEKLY/KPIS/PHQ9_DISTRIBUTION/CURRICULUM_OUTCOMES`
 * bằng dữ liệu thật từ `GET /api/v1/admin/reports/analytics` qua hook
 * `useSupervisorAnalytics()` (BE đã mở rộng payload với các field supervisor).
 *
 * Design editorial giữ nguyên 100%:
 *  - EditorialHero serif 44px
 *  - 4 EditorialStat grid 4-up
 *  - EditorialSection ruler-line
 *  - EditorialRowList + EditorialRow cho weeklySessions/PHQ-9/curriculum
 *
 * Empty case: từng section render `<EditorialEmpty>` khi thiếu data.
 *
 * Thay đổi:
 *  - 4 mảng mock đầu file đã bị xoá, toàn bộ đến từ hook.
 *  - PHQ-9 bucket label chuyển từ format cũ (`None (0-4)`) sang bucket label
 *    của BE (`0–4 (minimal)`) — không phải editorial copy mà là data shape.
 *  - Curriculum `avgImprovement` (PHQ-9 cải thiện TB) — field MỚI từ BE.
 */
export function SupervisorReportsPage() {
  const { data, isLoading } = useSupervisorAnalytics()

  // Tránh crash khi `data` chưa sẵn — mọi truy cập sau đều dùng default an toàn.
  const kpis = data?.kpis
  const weeklySessions = data?.weeklySessions ?? []
  const phq9Distribution = data?.phq9Distribution ?? []
  const curriculumCompletion = data?.curriculumCompletion ?? []

  /** Weekly bar chart — bảo đảm đủ 7 day kể cả khi BE không trả đủ. */
  const weeklyFull = WEEKDAY_ORDER.map((w) => {
    const found = weeklySessions.find((d) => d.day === w.day)
    return { day: w.day, label: w.label, value: found?.value ?? 0 }
  })
  const weeklyMax = Math.max(1, ...weeklyFull.map((d) => d.value))
  const totalWeekly = weeklyFull.reduce((s, d) => s + d.value, 0)

  const totalPhq9 = phq9Distribution.reduce((s, d) => s + d.count, 0)

  // KPI display — map icon + caption, value = 0 khi data rỗng (KHÔNG dùng mock).
  const kpiCards = [
    {
      value: kpis?.totalSessions30d ?? 0,
      caption: 'Tổng phiên',
      suffix: undefined,
      Icon: Users,
      severity: null,
    },
    {
      value: kpis?.avgSessionDurationMin ?? 0,
      caption: 'Thời lượng TB',
      suffix: ' phút',
      Icon: Clock,
      severity: null,
    },
    {
      value: kpis?.homeworkCompletionPct ?? 0,
      caption: 'Hoàn thành bài tập',
      suffix: '%',
      Icon: TrendingUp,
      severity: null,
    },
    {
      value: kpis?.phq9ImprovementPct ?? 0,
      caption: 'PHQ-9 cải thiện TB',
      suffix: '%',
      Icon: TrendingDown,
      severity: null,
    },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-12">
      <EditorialHero
        eyebrow="Báo cáo"
        title="Hiệu suất"
        em="lâm sàng"
        description="Hiệu suất điều trị, xu hướng PHQ-9, kết quả theo chương trình giảng dạy."
      />

      {/* KPIs */}
      <EditorialSection eyebrow="Một." title="Chỉ số tổng quan" animationDelay={120}>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((k) => {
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

      {/* Sessions tuần */}
      <EditorialSection
        eyebrow="Hai."
        title="Phiên trong tuần"
        meta={`Tổng: ${totalWeekly} phiên`}
        animationDelay={220}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy dữ liệu phiên tuần." />
        ) : totalWeekly === 0 ? (
          <EditorialEmpty eyebrow="Mới." message="Chưa có phiên nào trong tuần này." />
        ) : (
          <EditorialRowList stagger={240} increment={50} scroll="Danh sách phiên trong tuần">
            {weeklyFull.map((d) => {
              const pct = Math.round((d.value / weeklyMax) * 100)
              return (
                <EditorialRow key={d.day}>
                  <div className="flex items-center gap-4">
                    <span
                      className="w-12 shrink-0 text-[12px] uppercase tracking-[0.14em] text-slate-500"
                      style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
                    >
                      {d.label}
                    </span>
                    <span
                      className="text-[20px] font-medium tabular-nums text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {d.value}
                    </span>
                    <div className="ml-auto h-2 w-40 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-brand-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </EditorialRow>
              )
            })}
          </EditorialRowList>
        )}
      </EditorialSection>

      {/* PHQ-9 distribution */}
      <EditorialSection
        eyebrow="Ba."
        title={`Phân bố PHQ-9 (${totalPhq9} KH)`}
        animationDelay={320}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy phân bố PHQ-9." />
        ) : totalPhq9 === 0 ? (
          <EditorialEmpty eyebrow="Mới." message="Chưa có dữ liệu PHQ-9." />
        ) : (
          <EditorialRowList stagger={340} increment={50} scroll="Danh sách phiên trong tuần">
            {phq9Distribution.map((b, idx) => (
              <EditorialRow key={b.bucket}>
                <div className="flex items-center gap-4">
                  <span
                    className={`w-44 shrink-0 text-[12px] ${idx >= 3 ? 'font-bold text-slate-900' : 'text-slate-700'}`}
                  >
                    {b.bucket}
                  </span>
                  <span
                    className="text-[20px] font-medium tabular-nums text-slate-900"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {b.count}
                    <span className="ml-2 text-sm text-slate-400">{b.percent}%</span>
                  </span>
                  <div className="ml-auto h-2 w-40 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${PHQ9_BUCKET_COLORS[idx] ?? 'bg-slate-400'}`}
                      style={{ width: `${b.percent * 2.5}%` }}
                    />
                  </div>
                </div>
              </EditorialRow>
            ))}
          </EditorialRowList>
        )}
      </EditorialSection>

      {/* Curriculum outcomes */}
      <EditorialSection
        eyebrow="Bốn."
        title="Hiệu quả theo chương trình giảng dạy"
        animationDelay={420}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy hiệu quả chương trình giảng dạy." />
        ) : curriculumCompletion.length === 0 ? (
          <EditorialEmpty
            eyebrow="Trống."
            message="Chưa có chương trình giảng dạy nào được gán cho bệnh nhân."
          />
        ) : (
          <EditorialRowList
            stagger={440}
            increment={50}
            scroll="Danh sách hiệu quả theo chương trình giảng dạy"
          >
            {curriculumCompletion.map((c) => {
              const completionPct =
                c.enrolled > 0 ? Math.round((c.completed / c.enrolled) * 100) : 0
              const improvementPct = Math.round(c.avgImprovement ?? 0)
              return (
                <EditorialRow key={c.curriculumId}>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      <div
                        className="flex-1 text-[15px] font-medium text-slate-900"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {c.curriculumName}
                      </div>
                      <Badge variant="info" className="text-[10px]">
                        {c.completed}/{c.enrolled} ({completionPct}%)
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 pl-7">
                      <span className="text-[11px] uppercase tracking-[0.14em] text-slate-500">
                        PHQ-9 cải thiện
                      </span>
                      <span
                        className="text-[16px] font-medium tabular-nums text-emerald-700"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {improvementPct}
                        <span className="ml-1 text-sm text-slate-400">%</span>
                      </span>
                      <div className="ml-auto h-1.5 w-32 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${improvementPct}%` }}
                        />
                      </div>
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
