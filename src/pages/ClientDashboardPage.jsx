import { Activity, ArrowRight, Brain, ClipboardList, FileQuestion, Heart, MessageCircle, PenLine, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  Badge,
  Button,
  Card,
  CardContent,
  Counter,
  DecorativeBlob,
  SectionHeading,
} from '@/components/ui'
import { formatDateTime, severityColor, severityLabel } from '@/core/format'
import { getCurrentUser } from '@/data/mockAuth'
import { severityFromScore } from '@/shared/constants/severity'

/**
 * @file ClientDashboardPage — với design soul: stat cards gradient + quick actions grid.
 */
export function ClientDashboardPage() {
  const user = getCurrentUser()
  const phq9 = { score: 12, severity: severityFromScore(12) }
  const upcomingSessions = [
    { id: 1, counselor: 'TS. Trần Thanh Hà', when: '2026-10-08T09:00:00' },
  ]
  const homework = [
    { id: 1, title: 'Nhật ký suy nghĩ tuần 2', due: '2026-10-10' },
  ]

  // Mức nguy hiểm: 15+ điểm PHQ-9 cần can thiệp an toàn tích cực.
  const isCrisis = phq9.score >= 15

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-eduwell p-6 text-white shadow-glow-brand sm:p-8">
        <DecorativeBlob color="primary" size="md" position="top-right" opacity={0.25} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.2} />
        <div className="relative flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge variant="brand" className="mb-2 bg-white/20 text-white">
              <Sparkles className="h-3 w-3" /> Hôm nay
            </Badge>
            <h1 className="text-2xl font-extrabold sm:text-3xl">
              Xin chào, {user?.fullName ?? 'bạn'} 👋
            </h1>
            <p className="mt-1 text-white/90">
              Tiếp tục hành trình chăm sóc sức khỏe tinh thần của bạn
            </p>
          </div>
          <Link to="/client/mood" className="cbt-btn-pill bg-white text-brand-700 hover:bg-white">
            <Heart className="h-4 w-4" fill="currentColor" /> Ghi mood hôm nay
          </Link>
        </div>
      </div>

      {/* Crisis banner nếu PHQ-9 cao */}
      {isCrisis && (
        <div className="cbt-crisis-banner">
          <div className="cbt-crisis-banner-icon">
            <Heart className="h-4 w-4" fill="currentColor" />
          </div>
          <div>
            <div className="font-bold text-red-900">Chúng tôi quan tâm đến bạn</div>
            <div className="text-sm text-red-800">
              Điểm PHQ-9 của bạn đang ở mức đáng lo ngại. Hãy gọi ngay đường dây hỗ trợ{' '}
              <a href="tel:18001567" className="font-bold underline">
                1800 1567
              </a>{' '}
              (miễn phí, 24/7) hoặc liên hệ tham vấn viên.
            </div>
          </div>
        </div>
      )}

      {/* Stats row */}
      <div className="cbt-stagger grid gap-4 md:grid-cols-3">
        <div className="cbt-stat-card">
          <div className="flex items-start justify-between">
            <div>
              <div className="cbt-stat-card-label">PHQ-9 gần nhất</div>
              <div
                className="mt-1 text-3xl font-black"
                style={{ color: severityColor(phq9.severity) }}
              >
                {phq9.score}<span className="text-base font-medium text-[var(--color-muted)]">/27</span>
              </div>
              <Badge variant="info" className="mt-2">{severityLabel(phq9.severity)}</Badge>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              <ClipboardList className="h-5 w-5" />
            </div>
          </div>
          <Link
            to="/client/intake"
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            Làm lại đánh giá <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="cbt-stat-card">
          <div className="flex items-start justify-between">
            <div>
              <div className="cbt-stat-card-label">Phiên sắp tới</div>
              <div className="cbt-stat-card-value mt-1">
                <Counter target={upcomingSessions.length} duration={1200} />
              </div>
              {upcomingSessions[0] && (
                <p className="mt-2 text-sm text-[var(--color-muted)]">
                  với {upcomingSessions[0].counselor}
                </p>
              )}
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              <MessageCircle className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-xs text-[var(--color-muted)]">
            {upcomingSessions[0]
              ? formatDateTime(upcomingSessions[0].when)
              : 'Chưa có lịch'}
          </p>
        </div>

        <div className="cbt-stat-card">
          <div className="flex items-start justify-between">
            <div>
              <div className="cbt-stat-card-label">Bài tập chưa nộp</div>
              <div className="cbt-stat-card-value mt-1">
                <Counter target={homework.length} duration={1200} />
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              <PenLine className="h-5 w-5" />
            </div>
          </div>
          <Link
            to="/client/exercises"
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            Xem bài tập <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Quick actions */}
      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Nhanh" title="Hành động nhanh" />
          <div className="cbt-stagger mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/client/intake"
              className="group flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-gradient-to-br from-brand-50 to-white p-4 text-center transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-eduwell text-white shadow-glow-brand transition-transform duration-200 group-hover:scale-110">
                <ClipboardList className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold">Đánh giá PHQ-9</span>
            </Link>

            <Link
              to="/client/chat"
              className="group flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-gradient-to-br from-brand-50 to-white p-4 text-center transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-eduwell text-white shadow-glow-brand transition-transform duration-200 group-hover:scale-110">
                <MessageCircle className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold">Chat với AI</span>
            </Link>

            <Link
              to="/client/mood"
              className="group flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-gradient-to-br from-brand-50 to-white p-4 text-center transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-eduwell text-white shadow-glow-brand transition-transform duration-200 group-hover:scale-110">
                <Activity className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold">Ghi mood</span>
            </Link>

            <Link
              to="/client/articles"
              className="group flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-gradient-to-br from-brand-50 to-white p-4 text-center transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-eduwell text-white shadow-glow-brand transition-transform duration-200 group-hover:scale-110">
                <Brain className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold">Đọc bài viết</span>
            </Link>

            <Link
              to="/client/quizzes"
              className="group flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-gradient-to-br from-brand-50 to-white p-4 text-center transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-eduwell text-white shadow-glow-brand transition-transform duration-200 group-hover:scale-110">
                <FileQuestion className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold">Quiz của tôi</span>
            </Link>

            {/* Ôn tập AI: sinh câu hỏi ngẫu nhiên/theo chủ đề, không cần tham
                vấn viên giao bài — tách bạch với "Quiz của tôi" ở trên. */}
            <Link
              to="/client/quiz"
              className="group flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-gradient-to-br from-brand-50 to-white p-4 text-center transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-eduwell text-white shadow-glow-brand transition-transform duration-200 group-hover:scale-110">
                <Brain className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold">Ôn tập AI</span>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Recent activity / homework */}
      <Card>
        <CardContent className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">Bài tập sắp đến hạn</h2>
            <Link to="/client/exercises" className="text-sm font-semibold text-brand-600 hover:underline">
              Xem tất cả
            </Link>
          </div>
          <div className="space-y-3">
            {homework.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between rounded-lg border border-[var(--color-border)] p-3 transition-colors hover:bg-[var(--color-surface-2)]"
              >
                <div>
                  <div className="font-semibold">{h.title}</div>
                  <div className="text-xs text-[var(--color-muted)]">
                    Hạn nộp: {h.due}
                  </div>
                </div>
                <Badge variant="warning">Sắp đến hạn</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
