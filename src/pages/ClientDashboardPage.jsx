import { Link } from 'react-router-dom'

import { Badge, Button, Card, CardContent } from '@/components/ui'
import { severityColor, severityLabel } from '@/core/format'
import { ROLE_HOME_PATH } from '@/shared/constants/roles'
import { getCurrentUser } from '@/data/mockAuth'

/**
 * @file ClientDashboardPage — replaces public/client/dashboard.html.
 */
export function ClientDashboardPage() {
  const user = getCurrentUser()
  // Mock PHQ-9 score — sẽ load từ storage/API sau
  const phq9 = { score: 12, severity: 'moderate' }
  const upcomingSessions = [
    { id: 1, counselor: 'TS. Trần Thanh Hà', when: '2026-10-08T09:00:00' },
  ]
  const homework = [
    { id: 1, title: 'Nhật ký suy nghĩ tuần 2', due: '2026-10-10' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Xin chào, {user?.fullName}</h1>
        <p className="text-[var(--color-muted)]">Tiếp tục hành trình chăm sóc sức khỏe tinh thần của bạn</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="text-sm text-[var(--color-muted)]">PHQ-9 gần nhất</div>
            <div className="mt-1 text-2xl font-bold" style={{ color: severityColor(phq9.severity) }}>
              {phq9.score}/27
            </div>
            <Badge variant="info" className="mt-2">{severityLabel(phq9.severity)}</Badge>
            <Link to="/client/intake" className="mt-3 inline-block text-sm text-[var(--color-brand-600)] hover:underline">
              Làm lại đánh giá →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="text-sm text-[var(--color-muted)]">Phiên sắp tới</div>
            <div className="mt-1 text-2xl font-bold">{upcomingSessions.length}</div>
            {upcomingSessions[0] && (
              <p className="mt-2 text-sm text-[var(--color-muted)]">
                với {upcomingSessions[0].counselor}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="text-sm text-[var(--color-muted)]">Bài tập chưa nội</div>
            <div className="mt-1 text-2xl font-bold">{homework.length}</div>
            <Link to="/client/exercises" className="mt-2 inline-block text-sm text-[var(--color-brand-600)] hover:underline">
              Xem bài tập →
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-5">
          <h2 className="text-lg font-semibold">Hành động nhanh</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/client/intake"><Button variant="brand">Đánh giá PHQ-9</Button></Link>
            <Link to="/client/chat"><Button variant="outline">Chat với AI</Button></Link>
            <Link to="/client/mood"><Button variant="outline">Ghi mood</Button></Link>
            <Link to={ROLE_HOME_PATH.client}><Button variant="ghost">Về dashboard</Button></Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}