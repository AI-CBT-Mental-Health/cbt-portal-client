import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'

import { ContextAssistant } from '@/features/ai/ui/ContextAssistant'
import { useLearning } from '@/features/curricula/data/useLearning'
import { AssignmentCalendar } from '@/features/curricula/ui/AssignmentCalendar'
import { CancelProgramDialog } from '@/features/curricula/ui/CancelProgramDialog'
import { LearningWorkspace } from '@/features/curricula/ui/LearningWorkspace'
import {
  AppointmentCatalog,
  ProgramCatalog,
  ProgramOverview,
} from '@/features/curricula/ui/ProgramCatalog'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'
import { useAuthStore } from '@/stores/authStore'

export function TherapyLearningPage() {
  const { clientId: routeClientId, courseId } = useParams()
  const [searchParams] = useSearchParams()
  const [cancelling, setCancelling] = useState(null)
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
  const notificationSessionId = searchParams.get('sessionId')
  const notificationProgram =
    notificationSessionId &&
    programs.find((program) =>
      program.appointments.some((appointment) => appointment.id === notificationSessionId),
    )
  if (!courseId && notificationProgram) {
    const appointment = notificationProgram.appointments.find(
      (item) => item.id === notificationSessionId,
    )
    return (
      <Navigate
        replace
        to={`${base}/courses/${encodeURIComponent(notificationProgram.curriculum.id)}?sessionNumber=${appointment.sessionNumber}&appointmentId=${encodeURIComponent(appointment.id)}&notificationTarget=${encodeURIComponent(appointment.id)}`}
      />
    )
  }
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
        client={data.client}
        base={base}
        therapist={therapist}
      />
    )
  return (
    <div className="care-learning-page mx-auto w-full max-w-6xl space-y-8 py-6 sm:py-8">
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
        description="Lộ trình điều trị, tài liệu trị liệu và lịch hẹn tham vấn."
      />
      {routeClientId && therapist && (
        <ContextAssistant
          capability="overview"
          clientId={clientId}
          title="Chuẩn bị buổi gặp cùng AI"
        />
      )}
      {user?.role === 'client' && searchParams.get('tab') === 'mine' && (
        <AssignmentCalendar assignments={data.assignments || []} />
      )}
      <ProgramOverview programs={programs} />
      {data?.phq9 && (
        <p className="cbt-surface p-5">
          PHQ-9: <strong>{data.phq9.score}/27</strong>
          {data.phq9.score >= 15 ? ' · Cần theo dõi an toàn mỗi buổi' : ''}
        </p>
      )}
      {routeClientId && (
        <section
          className="flex flex-wrap gap-6 rounded-2xl border bg-white p-5 text-sm text-slate-600"
          aria-label="Hồ sơ khách hàng"
        >
          <span>Tuổi: {data?.client?.age || '—'}</span>
          <span>Giới tính: {data?.client?.gender || '—'}</span>
          <span>{data?.client?.totalSessions || 0} buổi đã hoàn thành</span>
        </section>
      )}
      {user?.role === 'client' &&
        programs.some((program) =>
          program.appointments.some((item) => item.status === 'cancelled'),
        ) && (
          <section
            aria-label="Thông báo lịch hẹn đã hủy"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-5"
          >
            <h2 className="font-semibold text-amber-900">Lịch hẹn đã hủy</h2>
            <ul className="mt-3 space-y-2 text-sm text-amber-950">
              {programs.flatMap((program) =>
                program.appointments
                  .filter((item) => item.status === 'cancelled')
                  .map((item) => (
                    <li key={item.id}>
                      <Link
                        className="underline"
                        to={`${base}/courses/${encodeURIComponent(program.curriculum.id)}`}
                      >
                        {program.curriculum.title} · Buổi {item.sessionNumber}
                        {item.scheduledAt
                          ? ` · ${new Date(item.scheduledAt).toLocaleString('vi-VN')}`
                          : ''}
                      </Link>{' '}
                      — Đã hủy, lịch hẹn này không còn diễn ra.
                    </li>
                  )),
              )}
            </ul>
          </section>
        )}
      {user?.role === 'client' && <AppointmentCatalog programs={programs} base={base} />}
      <ProgramCatalog
        programs={programs}
        base={base}
        mine={searchParams.get('tab') === 'mine'}
        canCancel={user?.role === 'client'}
        onCancel={setCancelling}
      />
      {cancelling && (
        <CancelProgramDialog program={cancelling} onClose={() => setCancelling(null)} />
      )}
    </div>
  )
}
