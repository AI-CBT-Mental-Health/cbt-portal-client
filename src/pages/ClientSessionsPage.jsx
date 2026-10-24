import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
  Video,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge, Button, Card, CardContent, SectionHeading } from '@/components/ui'
import { formatDateTime } from '@/core/format'
import { useCounselors } from '@/features/counselors/data/useCounselors'
import { useClientSessions } from '@/features/schedule/data/useClientSessions'

/**
 * @file ClientSessionsPage — client xem sessions sắp tới + lịch sử + homework.
 *
 * Toàn bộ dữ liệu lấy từ hook `useClientSessions` (gom 3 nguồn BE:
 * `/schedule/sessions` + `/quizzes/assignments`). Trước đây có 3 mảng
 * hard-code `UPCOMING`/`HISTORY`/`HOMEWORK` ngay đầu file — đã gỡ vì:
 *  1. Mỗi lần test thấy data trùng cũ, không phân biệt được "đang test
 *     thật" hay "đang nhìn mock".
 *  2. Không thể cover flow client mới (chưa có buổi nào, chỉ có homework,
 *     hoặc chỉ có completed).
 *
 * Style giữ nguyên: page này dùng `cbt-section-heading` + `Card` (khác
 * với các trang đã refactor sang EditorialHero) — không redesign, chỉ
 * thay data.
 */

function resolveCounselorName(counselorId, counselors) {
  if (!counselorId || !counselors) return 'Tham vấn viên'
  const found = counselors.find((c) => c.id === counselorId)
  return found?.fullName || 'Tham vấn viên'
}

export function ClientSessionsPage() {
  const { upcoming, history, homework, isLoading, isError } = useClientSessions()
  const { data: counselorsData } = useCounselors()
  const counselors = counselorsData?.counselors || []

  if (isError) {
    return (
      <div className="space-y-6">
        <div className="cbt-section-heading" data-divider="true">
          <h6>Buổi trị liệu</h6>
          <h4>Buổi trị liệu <em>của tôi</em></h4>
          <p>Quản lý lịch buổi hẹn, xem lịch sử và hoàn thành bài tập.</p>
        </div>
        <p className="text-[14px] text-rose-700">
          Không tải được dữ liệu buổi hẹn. Vui lòng thử lại sau ít phút.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Buổi trị liệu</h6>
        <h4>Buổi trị liệu <em>của tôi</em></h4>
        <p>Quản lý lịch buổi hẹn, xem lịch sử và hoàn thành bài tập.</p>
      </div>

      {/* Upcoming */}
      <Card variant="gradient-border">
        <div className="h-1.5 rounded-t-[var(--radius-card)] bg-eduwell" />
        <CardContent className="p-6">
          <SectionHeading eyebrow="Sắp tới" title="Buổi tiếp theo" icon={Calendar} />
          {isLoading ? (
            <p className="mt-3 text-[14px] text-[var(--color-muted)]">Đang tải buổi hẹn…</p>
          ) : upcoming.length === 0 ? (
            <p className="mt-3 text-[14px] text-[var(--color-muted)]">
              Bạn chưa có buổi hẹn sắp tới.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {upcoming.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center gap-4 rounded-lg bg-brand-50 p-4">
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand">
                    <Calendar className="h-4 w-4" />
                    <span className="text-xs font-bold">
                      {new Date(s.scheduledAt).toLocaleDateString('vi-VN', { day: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="truncate font-bold">
                      Buổi {s.sessionNumber ?? '?'}: {s.title || 'Buổi trị liệu'}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDateTime(s.scheduledAt)}
                      </span>
                      <span>với {resolveCounselorName(s.counselorId, counselors)}</span>
                    </div>
                  </div>
                  <Button variant="brand" size="lg">
                    <Video className="h-4 w-4" /> Tham gia
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Homework */}
      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Bài tập" title="Bài tập cần hoàn thành" icon={Sparkles} />
          {isLoading ? (
            <p className="mt-3 text-[14px] text-[var(--color-muted)]">Đang tải bài tập…</p>
          ) : homework.length === 0 ? (
            <p className="mt-3 text-[14px] text-[var(--color-muted)]">
              Bạn không có bài tập nào đang chờ.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {homework.map((hw) => (
                <Link
                  key={hw.id}
                  to="/client/exercises"
                  className="flex items-center gap-3 rounded-lg border p-3 transition hover:border-brand-300 hover:bg-brand-50"
                >
                  <FileText className="h-5 w-5 text-brand-600" />
                  <div className="flex-1">
                    <div className="font-medium">{hw.quizTitle || hw.title || 'Bài tập'}</div>
                    <div className="text-xs text-[var(--color-muted)]">
                      Hạn: {hw.dueDate ? formatDateTime(hw.dueDate) : '—'}
                    </div>
                  </div>
                  <Badge variant="info">Đang làm</Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* History */}
      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Lịch sử" title="Các buổi đã hoàn thành" />
          {isLoading ? (
            <p className="mt-3 text-[14px] text-[var(--color-muted)]">Đang tải lịch sử…</p>
          ) : history.length === 0 ? (
            <p className="mt-3 text-[14px] text-[var(--color-muted)]">
              Bạn chưa có buổi học nào hoàn thành.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {history.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-lg border p-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  <div className="flex-1">
                    <div className="font-medium">Buổi {s.sessionNumber ?? '?'}</div>
                    <div className="text-xs text-[var(--color-muted)]">
                      {formatDateTime(s.scheduledAt)} • với {resolveCounselorName(s.counselorId, counselors)}
                    </div>
                  </div>
                  <Link to="/client/exercises">
                    <Button variant="outline" size="sm">
                      Xem lại
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
