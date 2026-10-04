import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardList,
  Eye,
  Heart,
  MessageCircle,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react'

import {
  Badge,
  Card,
  CardContent,
  Counter,
  DecorativeBlob,
  Progress,
  SectionHeading,
} from '@/components/ui'

const STATS = [
  { label: 'TVV đang hoạt động', value: 8, icon: Users, color: 'text-brand-600' },
  { label: 'Threads theo dõi', value: 24, icon: MessageCircle, color: 'text-emerald-600' },
  { label: 'Cảnh báo', value: 3, icon: AlertTriangle, color: 'text-red-600' },
  { label: 'PHQ-9 cải thiện TB', value: 42, icon: TrendingDown, suffix: '%', color: 'text-emerald-600' },
]

const RECENT_ALERTS = [
  {
    id: 1,
    level: 'high',
    text: 'KH #C-203: PHQ-9 Q9 = 2, tăng từ 0 tuần trước',
    when: '5 phút trước',
    type: 'crisis',
  },
  {
    id: 2,
    level: 'high',
    text: 'TVV #5 chưa review note 3 ngày',
    when: '2h trước',
    type: 'supervision',
  },
  {
    id: 3,
    level: 'medium',
    text: 'PHQ-9 KH #12 tăng từ 8 → 14 (cần theo dõi)',
    when: '5h trước',
    type: 'phq9',
  },
  {
    id: 4,
    level: 'medium',
    text: 'Tỷ lệ hoàn thành homework tuần giảm 8%',
    when: '1 ngày',
    type: 'completion',
  },
  { id: 5, level: 'low', text: 'KH #45 chưa đăng nhập 5 ngày', when: '1 ngày', type: 'engagement' },
]

const COUNSELOR_PERFORMANCE = [
  {
    id: 't-001',
    name: 'TS. Trần Thanh Hà',
    activeClients: 12,
    avgPhq9Improvement: 48,
    homeworkCompletion: 92,
    crisisCases: 2,
  },
  {
    id: 't-004',
    name: 'ThS. Phạm Quốc Đạt',
    activeClients: 8,
    avgPhq9Improvement: 52,
    homeworkCompletion: 88,
    crisisCases: 3,
  },
  {
    id: 't-005',
    name: 'TS. Hoàng Văn Nam',
    activeClients: 15,
    avgPhq9Improvement: 45,
    homeworkCompletion: 85,
    crisisCases: 1,
  },
]

/**
 * @file SupervisorDashboardPage — clinical-grade với PHQ-9 trends, crisis tracking, performance.
 */
export function SupervisorDashboardPage() {
  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-eduwell p-6 text-white shadow-glow-brand sm:p-8">
        <DecorativeBlob color="primary" size="md" position="top-right" opacity={0.3} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.25} />
        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
            <Eye className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-wide text-white/80">Giám sát</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Dashboard giám sát</h1>
            <p className="mt-1 text-white/90">
              Tổng quan hoạt động điều trị, phát hiện khủng hoảng sớm, hiệu quả trị liệu
            </p>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {STATS.map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="cbt-stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="cbt-stat-card-label">{s.label}</div>
                  <div className="cbt-stat-card-value mt-1">
                    <Counter target={s.value} duration={1500} />
                    {s.suffix}
                  </div>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 ${s.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Crisis alerts */}
        <Card>
          <CardContent className="p-6">
            <SectionHeading
              eyebrow="Cảnh báo"
              title="Cảnh báo cần xử lý"
              icon={ShieldAlert}
            />
            <div className="cbt-stagger mt-4 space-y-2">
              {RECENT_ALERTS.map((a) => (
                <div
                  key={a.id}
                  className={`flex items-start gap-3 rounded-lg border p-3 ${
                    a.level === 'high'
                      ? 'border-red-300 bg-red-50'
                      : a.level === 'medium'
                        ? 'border-amber-300 bg-amber-50'
                        : 'border-[var(--color-border)]'
                  }`}
                >
                  {a.level === 'high' ? (
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                  ) : (
                    <AlertTriangle
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        a.level === 'medium' ? 'text-amber-500' : 'text-sky-500'
                      }`}
                    />
                  )}
                  <div className="flex-1">
                    <div className="text-sm font-semibold">{a.text}</div>
                    <div className="text-xs text-[var(--color-muted)]">{a.when}</div>
                  </div>
                  <Badge
                    variant={a.level === 'high' ? 'destructive' : a.level === 'medium' ? 'warning' : 'info'}
                  >
                    {a.type}
                  </Badge>
                </div>
              ))}
            </div>
            <Link
              to="/supervisor/threads"
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:gap-2 hover:text-brand-700"
            >
              Xem tất cả threads <Activity className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        {/* Counselor performance */}
        <Card>
          <CardContent className="p-6">
            <SectionHeading
              eyebrow="Hiệu quả"
              title="Hiệu quả TVV"
              icon={Award}
            />
            <div className="mt-4 space-y-3">
              {COUNSELOR_PERFORMANCE.map((c) => (
                <div key={c.id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">{c.name}</h3>
                    <Badge variant="info">{c.activeClients} KH</Badge>
                  </div>
                  <div className="mt-2 space-y-1.5 text-xs">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--color-muted)]">PHQ-9 cải thiện TB</span>
                        <span className="font-bold text-emerald-600">
                          <TrendingDown className="inline h-3 w-3" /> {c.avgPhq9Improvement}%
                        </span>
                      </div>
                      <Progress value={c.avgPhq9Improvement} className="mt-1 h-1" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--color-muted)]">Hoàn thành homework</span>
                        <span className="font-bold text-brand-700">{c.homeworkCompletion}%</span>
                      </div>
                      <Progress value={c.homeworkCompletion} className="mt-1 h-1" />
                    </div>
                    <div className="flex items-center justify-between text-[var(--color-muted)]">
                      <span>Crisis cases</span>
                      <span className="font-bold text-red-600">{c.crisisCases}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick links */}
      <div className="grid gap-3 md:grid-cols-3">
        <Link to="/supervisor/threads" className="block">
          <Card interactive>
            <CardContent className="flex items-center gap-3 p-4">
              <MessageCircle className="h-8 w-8 text-brand-600" />
              <div>
                <h3 className="font-bold">Threads realtime</h3>
                <p className="text-xs text-[var(--color-muted)]">Giám sát chat với crisis detection</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link to="/supervisor/reports" className="block">
          <Card interactive>
            <CardContent className="flex items-center gap-3 p-4">
              <ClipboardList className="h-8 w-8 text-emerald-600" />
              <div>
                <h3 className="font-bold">Reports lâm sàng</h3>
                <p className="text-xs text-[var(--color-muted)]">PHQ-9 trends, completion rates</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link to="/supervisor/reports" className="block">
          <Card interactive>
            <CardContent className="flex items-center gap-3 p-4">
              <Heart className="h-8 w-8 text-pink-600" />
              <div>
                <h3 className="font-bold">Clinical outcomes</h3>
                <p className="text-xs text-[var(--color-muted)]">Hiệu quả điều trị theo curriculum</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}