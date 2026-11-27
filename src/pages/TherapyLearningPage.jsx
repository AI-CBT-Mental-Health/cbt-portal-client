import {
  BookOpen,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  PauseCircle,
} from 'lucide-react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'

import { Progress } from '@/components/ui/progress'
import { useLearning } from '@/features/curricula/data/useLearning'
import { LearningWorkspace } from '@/features/curricula/ui/LearningWorkspace'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'
import { useAuthStore } from '@/stores/authStore'

const labels = {
  pending: 'Chờ xác nhận trong chat',
  active: 'Đang điều trị',
  completed: 'Đã hoàn thành',
  paused: 'Tạm dừng',
  dropped: 'Đã dừng',
}

export function TherapyLearningPage() {
  const { clientId: routeClientId, courseId } = useParams()
  const [searchParams] = useSearchParams()
  const user = useAuthStore((s) => s.user)
  const clientId = routeClientId || user?.id
  const therapist = user?.role === 'therapist'
  const { data, isLoading, error } = useLearning(clientId)
  const base = therapist
    ? `/therapist/clients/${encodeURIComponent(clientId)}`
    : user?.role === 'supervisor'
      ? `/supervisor/clients/${encodeURIComponent(clientId)}`
      : '/client/sessions'
  if (isLoading)
    return (
      <p role="status" className="p-8">
        Đang tải không gian trị liệu…
      </p>
    )
  if (error)
    return (
      <p role="alert" className="p-8 text-red-700">
        {error.message}
      </p>
    )
  const programs = (data?.programs || []).filter((p) => p.curriculum)
  const invitation = searchParams.get('invitation')
  const invitedProgram = programs.find((p) => p.enrollment.id === invitation)
  if (!courseId && invitedProgram && user?.role === 'client')
    return (
      <Navigate
        replace
        to={`${base}/courses/${encodeURIComponent(invitedProgram.curriculum.id)}`}
      />
    )
  const selected = programs.find((p) => p.curriculum.id === courseId)
  if (courseId && !selected)
    return (
      <p role="alert" className="p-8">
        Không tìm thấy chương trình.
      </p>
    )
  if (selected?.enrollment.status === 'pending')
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-10">
        <h1 className="text-2xl font-semibold">Chờ xác nhận tham gia</h1>
        <p>
          Khách hàng cần xác nhận lời mời tham gia chương trình trong cuộc trò chuyện với tham vấn
          viên trước khi bắt đầu.
        </p>
        <Link
          className="font-semibold text-brand-700 underline"
          to={therapist ? '/therapist/chat' : '/client/chat'}
        >
          Mở tin nhắn →
        </Link>
      </div>
    )
  if (selected)
    return (
      <LearningWorkspace
        key={selected.enrollment.id}
        program={selected}
        assignments={data.assignments}
        quizzes={data.quizzes}
        client={data.client}
        base={base}
        therapist={therapist}
      />
    )
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 py-6 sm:py-8">
      {routeClientId && (
        <Link
          to={therapist ? '/therapist/clients' : '/supervisor/clients'}
          className="inline-flex items-center gap-2 text-sm text-slate-600"
        >
          <ArrowLeft size={16} /> Khách hàng
        </Link>
      )}
      <ClientPageHeader
        title={routeClientId ? data?.client?.nickname : 'Chương trình của tôi'}
        description="Lộ trình trị liệu, học liệu và những buổi hẹn với tham vấn viên của bạn."
      />
      <section aria-label="Tổng quan chương trình" className="cbt-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-sm text-slate-600">
          <span>
            <strong className="text-xl">
              {programs.filter((p) => p.enrollment.status === 'active').length}
            </strong>{' '}
            đang điều trị
          </span>
          <span>
            <strong className="text-xl">
              {programs.filter((p) => p.enrollment.status === 'completed').length}
            </strong>{' '}
            đã hoàn thành
          </span>
          {data?.phq9 && (
            <span className={data.phq9.score >= 15 ? 'text-amber-800' : 'text-slate-600'}>
              PHQ-9: <strong>{data.phq9.score}/27</strong>
              {data.phq9.score >= 15 ? ' · Cần theo dõi an toàn mỗi buổi' : ''}
            </span>
          )}
        </div>
      </section>
      {routeClientId && (
        <section
          className="flex flex-wrap gap-6 rounded-2xl border bg-white p-5 text-sm text-slate-600"
          aria-label="Hồ sơ khách hàng"
        >
          <span>
            Mã ẩn danh: <strong>{data?.client?.anonCode || '—'}</strong>
          </span>
          <span>Tuổi: {data?.client?.age || '—'}</span>
          <span>Giới tính: {data?.client?.gender || '—'}</span>
          <span>{data?.client?.totalSessions || 0} buổi đã hoàn thành</span>
        </section>
      )}
      {user?.role === 'client' && (
        <section aria-label="Lịch hẹn với tham vấn viên" className="cbt-surface space-y-4 p-6">
          <h2 className="text-lg font-semibold">Lịch hẹn với tham vấn viên</h2>
          {programs
            .flatMap((p) =>
              p.appointments
                .filter((a) => a.status !== 'cancelled')
                .map((a) => ({ ...a, courseTitle: p.curriculum.title })),
            )
            .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
            .map((a) => (
              <Link
                key={a.id}
                className="block rounded-xl border p-4 hover:bg-slate-50"
                to={`${base}/courses/${encodeURIComponent(a.courseId)}?sessionNumber=${a.sessionNumber}&appointmentId=${encodeURIComponent(a.id)}`}
              >
                <p className="font-medium">
                  {a.courseTitle} · Buổi {a.sessionNumber}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {new Date(a.scheduledAt).toLocaleString('vi-VN')} · {a.durationMin} phút ·{' '}
                  {a.status === 'completed' ? 'Đã hoàn thành' : 'Đã lên lịch'}
                </p>
              </Link>
            ))}
          {!programs.some((p) => p.appointments.some((a) => a.status !== 'cancelled')) && (
            <p className="text-sm text-slate-500">
              Bạn chưa có lịch hẹn. Lịch mới từ tham vấn viên sẽ hiển thị tại đây.
            </p>
          )}
        </section>
      )}
      <section aria-label="Các chương trình điều trị" className="grid gap-5 sm:grid-cols-2">
        {programs.map(({ curriculum: c, enrollment: e, sessions }) => (
          <Link
            key={e.id}
            to={`${base}/courses/${encodeURIComponent(c.id)}${searchParams.get('tab') === 'mine' ? '?tab=mine' : ''}`}
            className="cbt-surface group flex flex-col overflow-hidden transition-colors hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          >
            <div className="flex items-center justify-between px-6 pt-6 text-brand-700">
              <BookOpen size={24} strokeWidth={1.75} aria-hidden="true" />
              <ArrowUpRight size={18} className="text-slate-400" aria-hidden="true" />
            </div>
            <div className="space-y-5 p-6">
              <p className="flex items-center gap-2 text-xs font-semibold text-brand-700">
                {e.status === 'completed' ? (
                  <CheckCircle2 size={15} />
                ) : e.status === 'paused' ? (
                  <PauseCircle size={15} />
                ) : (
                  <Calendar size={15} />
                )}
                {labels[e.status] || e.status}
              </p>
              <h2 className="text-xl font-semibold tracking-tight">{c.title}</h2>
              <p className="line-clamp-2 text-sm leading-relaxed text-slate-500">
                {c.summary || 'Lộ trình được tham vấn viên xây dựng dành cho bạn.'}
              </p>
              <div className="flex justify-between text-xs text-slate-500">
                <span>{sessions.length} buổi</span>
                <span>{e.progress}% hoàn thành</span>
              </div>
              <Progress className="h-1.5" value={e.progress} aria-label={`Tiến độ ${c.title}`} />
              <p className="text-sm font-semibold text-brand-700">
                {e.status === 'completed' ? 'Xem lại hành trình' : 'Vào chương trình'} →
              </p>
            </div>
          </Link>
        ))}
      </section>
      {!programs.length && (
        <p className="rounded-3xl border border-dashed p-12 text-center text-slate-500">
          Chưa có chương trình điều trị được giao.
        </p>
      )}
    </div>
  )
}
