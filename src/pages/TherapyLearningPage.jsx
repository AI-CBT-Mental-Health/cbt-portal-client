import {
  BookOpen,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  PauseCircle,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { useLearning } from '@/features/curricula/data/useLearning'
import { LearningWorkspace } from '@/features/curricula/ui/LearningWorkspace'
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
    <div className="mx-auto w-full max-w-6xl space-y-8 py-7 sm:py-10">
      {routeClientId && (
        <Link
          to={therapist ? '/therapist/clients' : '/supervisor/clients'}
          className="inline-flex items-center gap-2 text-sm text-slate-600"
        >
          <ArrowLeft size={16} /> Khách hàng
        </Link>
      )}
      <header className="rounded-3xl border border-white/80 bg-white/80 p-7 shadow-sm backdrop-blur-xl sm:p-10">
        <p className="text-xs font-semibold tracking-widest text-brand-700">
          Không gian học tập & trị liệu
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
          {routeClientId ? data?.client?.nickname : 'Hành trình của bạn'}
        </h1>
        <p className="mt-3 text-slate-500">
          {data?.client?.uniqueCode} · {programs.length} chương trình · Mỗi buổi, một bước tiến.
        </p>
        <div className="mt-7 flex flex-wrap gap-6 text-sm">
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
      </header>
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
      <section
        aria-label="Các chương trình điều trị"
        className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
      >
        {programs.map(({ curriculum: c, enrollment: e, sessions }) => (
          <Link
            key={e.id}
            to={`${base}/courses/${encodeURIComponent(c.id)}`}
            className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 motion-reduce:transform-none"
          >
            <div className="flex h-36 items-center justify-between bg-brand-50 p-7 text-brand-700">
              <BookOpen size={44} strokeWidth={1.2} />
              <ArrowUpRight className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none" />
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
              <progress
                className="h-1.5 w-full accent-brand-600"
                value={e.progress}
                max="100"
                aria-label={`Tiến độ ${c.title}`}
              />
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
