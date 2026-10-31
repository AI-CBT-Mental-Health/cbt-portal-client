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
import { cn } from '@/lib/utils'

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
/** The protagonist: average PHQ-9 improvement. Spans two columns. */
function OutcomeTile({ value, caption }) {
  const hasValue = value !== null && value !== undefined
  return (
    <div className="cbt-surface col-span-2 flex flex-col justify-between gap-4 p-6 lg:col-span-1 lg:row-span-1">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <TrendingDown className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        {caption}
      </div>
      <div
        className={cn(
          'flex items-baseline gap-1',
          hasValue ? 'text-emerald-700' : 'text-slate-300',
        )}
      >
        <span className="text-5xl font-semibold leading-none tracking-[-0.03em] tabular-nums">
          {hasValue ? value : '—'}
        </span>
        {hasValue && <span className="text-lg font-medium text-emerald-700/60">%</span>}
      </div>
      <p className="text-xs leading-relaxed text-slate-500">
        Mức giảm điểm PHQ-9 trung bình sau điều trị.
      </p>
    </div>
  )
}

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

  const maxPhq9Count = Math.max(1, ...phq9Distribution.map((b) => b.count))

  // Protagonist: did treatment work? value = 0 when data is empty (no mock).
  const outcome = { value: kpis?.phq9ImprovementPct ?? 0, caption: 'PHQ-9 cải thiện TB' }
  const operationalCards = [
    { value: kpis?.totalSessions30d ?? 0, caption: 'Tổng phiên', Icon: Users },
    {
      value: kpis?.avgSessionDurationMin ?? 0,
      caption: 'Thời lượng TB',
      suffix: ' phút',
      Icon: Clock,
    },
    {
      value: kpis?.homeworkCompletionPct ?? 0,
      caption: 'Hoàn thành bài tập',
      suffix: '%',
      Icon: TrendingUp,
    },
  ]

  return (
    <div className="mx-auto w-full max-w-5xl space-y-10 py-6 sm:py-8">
      <EditorialHero
        className="max-w-none"
        eyebrow="Báo cáo"
        title="Hiệu suất"
        em="lâm sàng"
        description="Hiệu suất điều trị, xu hướng PHQ-9, kết quả theo chương trình giảng dạy."
      />

      {/* KPIs — outcome tile leads, operational stats follow */}
      <section
        className="ed-rise grid grid-cols-2 gap-4 lg:grid-cols-4"
        style={{ animationDelay: '80ms' }}
        aria-label="Chỉ số tổng quan"
      >
        <OutcomeTile value={isLoading ? null : outcome.value} caption={outcome.caption} />
        {operationalCards.map((k) => (
          <EditorialStat
            key={k.caption}
            icon={k.Icon}
            value={isLoading ? null : k.value}
            caption={k.caption}
            suffix={k.suffix}
          />
        ))}
      </section>

      {/* Sessions tuần */}
      <EditorialSection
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
                    <span className="w-10 shrink-0 text-[13px] font-semibold text-slate-500">
                      {d.label}
                    </span>
                    <span className="w-12 text-[17px] font-semibold tabular-nums text-slate-900">
                      {d.value}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-900/[0.06]">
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
      <EditorialSection title={`Phân bố PHQ-9 (${totalPhq9} KH)`} animationDelay={320}>
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy phân bố PHQ-9." />
        ) : totalPhq9 === 0 ? (
          <EditorialEmpty eyebrow="Mới." message="Chưa có dữ liệu PHQ-9." />
        ) : (
          <EditorialRowList stagger={340} increment={50} scroll="Phân bố PHQ-9">
            {phq9Distribution.map((b, idx) => (
              <EditorialRow key={b.bucket}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span
                    className={cn(
                      'w-44 shrink-0 text-[13px]',
                      idx >= 3 ? 'font-semibold text-slate-900' : 'text-slate-700',
                    )}
                  >
                    {b.bucket}
                  </span>
                  <span className="w-20 text-[17px] font-semibold tabular-nums text-slate-900">
                    {b.count}
                    <span className="ml-2 text-sm font-medium text-slate-400">{b.percent}%</span>
                  </span>
                  <div className="h-2 min-w-24 flex-1 overflow-hidden rounded-full bg-slate-900/[0.06]">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        PHQ9_BUCKET_COLORS[idx] ?? 'bg-slate-400',
                      )}
                      style={{ width: `${(b.count / maxPhq9Count) * 100}%` }}
                    />
                  </div>
                </div>
              </EditorialRow>
            ))}
          </EditorialRowList>
        )}
      </EditorialSection>

      {/* Curriculum outcomes */}
      <EditorialSection title="Hiệu quả theo chương trình giảng dạy" animationDelay={420}>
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
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1 truncate text-[15px] font-semibold text-slate-900">
                        {c.curriculumName}
                      </div>
                      <Badge variant="info">
                        {c.completed}/{c.enrolled} ({completionPct}%)
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 pl-7">
                      <span className="text-xs font-medium text-slate-500">PHQ-9 cải thiện</span>
                      <span className="text-[15px] font-semibold tabular-nums text-emerald-700">
                        {improvementPct}
                        <span className="ml-0.5 text-sm text-slate-400">%</span>
                      </span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900/[0.06]">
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
