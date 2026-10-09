import {
  Activity,
  ArrowRight,
  Brain,
  ClipboardList,
  FileQuestion,
  Heart,
  MessageCircle,
  MessageSquare,
  PenLine,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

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
import { ConnectionRequestsBanner } from '@/features/connection-requests/ui/ConnectionRequestsBanner'
import { useClientDashboard } from '@/features/dashboard/data/useDashboard'
import { useChatThreads, useCreateThread } from '@/features/chat/data/useChatSocket'
import { phq9SeverityFromScore } from '@/features/phq9/domain/scoring'
import { useScheduleSessions } from '@/features/schedule/data/useSchedule'
import { getCurrentUser } from '@/stores/authStore'

/**
 * @file ClientDashboardPage — với design soul: stat cards gradient + quick actions grid.
 *
 * Toàn bộ số liệu đến từ `GET /dashboard/client` + `GET /schedule/sessions`.
 * Trước đây số PHQ-9 (12), phiên sắp tới và bài tập đều **ghi cứng** trong
 * component — mọi bệnh nhân thấy đúng một bệnh nhân giả, và bệnh nhân thật vẫn
 * không thấy điểm của mình. Đây là lý do cần đọc API chứ không phải mock.
 */
export function ClientDashboardPage() {
  const user = getCurrentUser()
  const navigate = useNavigate()
  const { data, isLoading, isError } = useClientDashboard()
  const { sessions } = useScheduleSessions()
  const { data: chatData } = useChatThreads()
  const createThread = useCreateThread()

  // Điểm PHQ-9 mới nhất. BE trả `phq9History` tối đa 10 bản ghi, mới nhất trước.
  const latestPhq9 = data?.phq9History?.[0]
  const phq9Score = latestPhq9?.score ?? null
  const phq9Severity = phq9Score != null ? phq9SeverityFromScore(phq9Score) : null

  // Buổi hẹn sắp tới: BE đã lọc theo `clientId = req.user.id` cho role client.
  const upcomingSessions = (sessions || [])
    .filter((s) => new Date(s.scheduledAt) >= new Date() && s.status !== 'cancelled')
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
    .slice(0, 3)

  // Mức nguy hiểm: 15+ điểm PHQ-9 cần can thiệp an toàn tích cực. Cờ `crisis`
  // (câu 9) ưu tiên hơn vì là dấu hiệu trực tiếp hơn tổng điểm.
  const isCrisis = latestPhq9?.crisis === true || (phq9Score != null && phq9Score >= 15)

  // Thread của client với assigned counselor (nếu có).
  const myThread = (chatData?.threads || [])[0] || null
  const handleOpenChat = () => {
    if (myThread) {
      navigate(`/client/chat/${myThread.id}`)
    } else if (data?.counselor?.id) {
      createThread.mutate(
        { counselorId: data.counselor.id },
        {
          onSuccess: (thread) => navigate(`/client/chat/${thread.id}`),
        },
      )
    } else {
      navigate('/client/chat')
    }
  }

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
              Điểm PHQ-9 của bạn đang ở mức đáng lo ngại. Hãy gọi ngay{' '}
              <a href="tel:111" className="font-bold underline">
                111
              </a>{' '}
              (khủng hoảng tâm lý, miễn phí, 24/7) hoặc{' '}
              <a href="tel:115" className="font-bold underline">
                115
              </a>{' '}
              (cấp cứu y tế).
            </div>
          </div>
        </div>
      )}

      {/* Connection requests banner (Phase 2) */}
      <ConnectionRequestsBanner />

      {/* Counselor card (Phase 10) — entry point chính vào chat với TVV */}
      {data?.counselor && (
        <Card>
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-eduwell text-base font-bold text-white shadow-glow-brand">
                <UserCheck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="truncate font-bold">
                    {data.counselor.title} {data.counselor.fullName}
                  </h3>
                  <Badge variant="success">Đã kết nối</Badge>
                </div>
                <p className="text-xs text-[var(--color-muted)]">
                  {data.counselor.specialty ||
                    'Tham vấn viên đang đồng hành cùng bạn trong quá trình trị liệu.'}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="brand"
                onClick={handleOpenChat}
                disabled={createThread.isPending}
                className="gap-1.5"
                data-testid="open-counselor-chat-button"
              >
                <MessageSquare className="h-4 w-4" />
                {myThread ? 'Mở chat' : createThread.isPending ? 'Đang mở...' : 'Bắt đầu chat'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats row */}
      <div className="cbt-stagger grid gap-4 md:grid-cols-3">
        <div className="cbt-stat-card">
          <div className="flex items-start justify-between">
            <div>
              <div className="cbt-stat-card-label">PHQ-9 gần nhất</div>
              {isLoading ? (
                <div className="mt-1 h-9 w-24 animate-pulse rounded bg-brand-50" />
              ) : phq9Score == null ? (
                <>
                  <div className="cbt-stat-card-value mt-1">—</div>
                  <Badge variant="info" className="mt-2">Chưa đánh giá</Badge>
                </>
              ) : (
                <>
                  <div
                    className="mt-1 text-3xl font-black"
                    style={{ color: severityColor(phq9Severity.level) }}
                  >
                    {phq9Score}
                    <span className="text-base font-medium text-[var(--color-muted)]">/27</span>
                  </div>
                  <Badge variant="info" className="mt-2">{severityLabel(phq9Severity.level)}</Badge>
                </>
              )}
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              <ClipboardList className="h-5 w-5" />
            </div>
          </div>
          <Link
            to="/client/screening"
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            Xem tiến triển &amp; làm lại <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="cbt-stat-card">
          <div className="flex items-start justify-between">
            <div>
              <div className="cbt-stat-card-label">Phiên sắp tới</div>
              <div className="cbt-stat-card-value mt-1">
                <Counter target={upcomingSessions.length} duration={1200} />
              </div>
              {data?.counselor && (
                <p className="mt-2 text-sm text-[var(--color-muted)]">
                  với {data.counselor.title} {data.counselor.fullName}
                </p>
              )}
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              <MessageCircle className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-xs text-[var(--color-muted)]">
            {upcomingSessions[0]
              ? formatDateTime(upcomingSessions[0].scheduledAt)
              : 'Chưa có lịch'}
          </p>
        </div>

        <div className="cbt-stat-card">
          <div className="flex items-start justify-between">
            <div>
              <div className="cbt-stat-card-label">Chương trình đang học</div>
              <div className="cbt-stat-card-value mt-1">
                <Counter target={data?.counts?.activeEnrollments ?? 0} duration={1200} />
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              <PenLine className="h-5 w-5" />
            </div>
          </div>
          <Link
            to="/client/curriculum"
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            Xem chương trình <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Safety plan + mood summary từ BE */}
      {(data?.safetyPlan || data?.counts?.moodLogs > 0) && !isError && (
        <div className="grid gap-4 md:grid-cols-2">
          {data?.safetyPlan && (
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">Safety Plan</h3>
                  <Badge variant={data.safetyPlan.completionPercent >= 100 ? 'success' : 'warning'}>
                    {data.safetyPlan.completionPercent}% hoàn thành
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-[var(--color-muted)]">
                  Cập nhật lần cuối {formatDateTime(data.safetyPlan.updatedAt)}
                </p>
                {data.safetyPlan.completionPercent < 100 && (
                  <Link
                    to="/client/crisis-support"
                    className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"
                  >
                    Hoàn thiện kế hoạch an toàn <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </CardContent>
            </Card>
          )}
          {data?.counts?.moodLogs > 0 && (
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">Mood log</h3>
                  <Badge variant="brand">{data.counts.moodLogs} lần ghi</Badge>
                </div>
                <p className="mt-2 text-sm text-[var(--color-muted)]">
                  Ghi cảm xúc hằng ngày giúp tham vấn viên theo dõi diễn biến của bạn.
                </p>
                <Link
                  to="/client/mood"
                  className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"
                >
                  Mở mood log <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Quick actions */}
      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Nhanh" title="Hành động nhanh" />
          <div className="cbt-stagger mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <QuickAction to="/client/intake" icon={ClipboardList} label="Đánh giá PHQ-9" />
            <QuickAction to="/client/screening" icon={Activity} label="Tiến triển &amp; GAD-7" />
            <QuickAction to="/client/chat" icon={MessageCircle} label="Chat với AI" />
            <QuickAction to="/client/mood" icon={PenLine} label="Ghi mood" />
            <QuickAction to="/client/articles" icon={Brain} label="Đọc bài viết" />
            <QuickAction to="/client/quizzes" icon={FileQuestion} label="Quiz của tôi" />
            <QuickAction to="/client/curriculum" icon={ClipboardList} label="Chương trình" />
          </div>
        </CardContent>
      </Card>

      {/* Buổi hẹn sắp tới */}
      <Card>
        <CardContent className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">Buổi hẹn sắp tới</h2>
            <Link to="/client/sessions" className="text-sm font-semibold text-brand-600 hover:underline">
              Xem tất cả
            </Link>
          </div>
          {upcomingSessions.length === 0 ? (
            <p className="text-sm text-[var(--color-muted)]">Chưa có buổi hẹn nào sắp tới.</p>
          ) : (
            <div className="space-y-3">
              {upcomingSessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg border border-[var(--color-border)] p-3 transition-colors hover:bg-[var(--color-surface-2)]"
                >
                  <div>
                    <div className="font-semibold">{s.title}</div>
                    <div className="text-xs text-[var(--color-muted)]">
                      {formatDateTime(s.scheduledAt)}
                      {s.clientName ? ` · ${s.clientName}` : ''}
                    </div>
                  </div>
                  <Badge variant="info">{s.duration} phút</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

/**
 * @param {{ to: string, icon: React.ComponentType<{className?: string}>, label: string }} props
 */
function QuickAction({ to, icon: Icon, label }) {
  return (
    <Link
      to={to}
      className="group flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-gradient-to-br from-brand-50 to-white p-4 text-center transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-eduwell text-white shadow-glow-brand transition-transform duration-200 group-hover:scale-110">
        <Icon className="h-6 w-6" />
      </div>
      <span className="text-sm font-semibold">{label}</span>
    </Link>
  )
}