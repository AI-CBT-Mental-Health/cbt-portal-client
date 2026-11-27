import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  MessageCircle,
  Pencil,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { useUpdateCurriculum, fromCurriculumApi } from '../data/useMyCurricula'

import { LearningSessionRoom } from './LearningSessionRoom'

import { CourseEditorModal } from '@/components/curriculum/course-editor-modal'
import { Button } from '@/components/ui'
import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'
import { useAuthStore } from '@/stores/authStore'

export function LearningWorkspace({
  program,
  assignments = [],
  quizzes = [],
  client,
  base,
  therapist,
}) {
  const { curriculum, enrollment, sessions, appointments } = program
  const [searchParams] = useSearchParams()
  const [number, setNumber] = useState(
    () => Number(searchParams.get('sessionNumber')) || sessions[0]?.number,
  )
  const [tab, setTab] = useState('content')
  const [editing, setEditing] = useState(false)
  const update = useUpdateCurriculum()
  const user = useAuthStore((s) => s.user)
  const lesson = sessions.find((s) => s.number === number) || sessions[0]
  const scheduled = appointments
    .filter((s) => s.sessionNumber === lesson?.number)
    .sort((a, b) => new Date(b.scheduledAt) - new Date(a.scheduledAt))
  const [appointmentId, setAppointmentId] = useState(() => searchParams.get('appointmentId'))
  const appointment = scheduled.find((s) => s.id === appointmentId) || scheduled[0]
  const canEdit = therapist && curriculum.authorCounselorId === user?.id
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 py-6">
      <Link to={base} className="inline-flex items-center gap-2 text-sm text-slate-500">
        <ArrowLeft size={16} /> Các chương trình · {client?.nickname}
      </Link>
      <header className="rounded-3xl bg-slate-900 p-7 text-white sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest text-teal-200">
              Chương trình trị liệu cá nhân
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              {curriculum.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
              {curriculum.summary}
            </p>
          </div>
          {canEdit && (
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil size={16} /> Chỉnh sửa chương trình
            </Button>
          )}
        </div>
        <div className="mt-6 flex items-center gap-4 text-sm">
          <BookOpen size={17} />
          <span>{sessions.length} buổi</span>
          <span>·</span>
          <span>{enrollment.progress}% hoàn thành</span>
        </div>
        <progress
          className="mt-4 h-1.5 w-full accent-teal-400"
          value={enrollment.progress}
          max="100"
          aria-label="Tiến độ chương trình"
        />
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[290px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-slate-200 bg-white lg:sticky lg:top-4">
          <h2 className="border-b p-5 text-sm font-semibold">Nội dung chương trình</h2>
          <ol className="divide-y divide-slate-100">
            {sessions.map((s, i) => (
              <li key={s.number}>
                <button
                  type="button"
                  onClick={() => {
                    setNumber(s.number)
                    setAppointmentId(null)
                    setTab('content')
                  }}
                  aria-current={lesson?.number === s.number ? 'step' : undefined}
                  className={`flex w-full items-start gap-3 p-5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600 ${lesson?.number === s.number ? 'bg-brand-50 text-brand-800' : 'hover:bg-slate-50'}`}
                >
                  <span className="mt-0.5 text-slate-400">
                    {((i + 1) / Math.max(sessions.length, 1)) * 100 <= enrollment.progress ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      String(s.number).padStart(2, '0')
                    )}
                  </span>
                  <span>
                    <span className="block text-sm font-medium">{s.title}</span>
                    <span className="mt-1 block text-xs text-slate-500">
                      {s.durationMin || curriculum.sessionDurationMin} phút ·{' '}
                      {(s.agenda || []).length} hoạt động
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </aside>
        <main className="min-w-0 space-y-5">
          {!lesson ? (
            <p>Chương trình chưa có nội dung.</p>
          ) : (
            <>
              <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <p className="text-xs font-semibold tracking-widest text-brand-700">
                  Buổi {lesson.number}
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight">{lesson.title}</h2>
                <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                  <Clock size={15} /> {lesson.durationMin || curriculum.sessionDurationMin} phút
                </p>
                <div
                  className="mt-6 flex gap-2 border-t pt-5"
                  role="group"
                  aria-label="Nội dung buổi"
                >
                  {[
                    ['content', 'Học liệu', FileText],
                    ['room', 'Phòng phiên', MessageCircle],
                    ['assignments', 'Bài tập', BookOpen],
                  ].map(([id, label, Icon]) => (
                    <button
                      key={id}
                      onClick={() => setTab(id)}
                      aria-pressed={tab === id}
                      className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-brand-600 ${tab === id ? 'bg-brand-50 text-brand-800' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                      <Icon size={16} />
                      {label}
                    </button>
                  ))}
                </div>
              </section>
              {tab === 'content' && <LessonContent lesson={lesson} />}
              {tab === 'room' && (
                <>
                  <section className="rounded-2xl border bg-white p-5">
                    <h3 className="flex items-center gap-2 font-semibold">
                      <Calendar size={17} /> Lịch hẹn của buổi
                    </h3>
                    {scheduled.length ? (
                      <select
                        aria-label="Chọn lịch hẹn"
                        value={appointment?.id || ''}
                        onChange={(e) => setAppointmentId(e.target.value)}
                        className="mt-3 w-full rounded-xl border p-3"
                      >
                        {scheduled.map((s) => (
                          <option key={s.id} value={s.id}>
                            {new Date(s.scheduledAt).toLocaleString('vi-VN')} ·{' '}
                            {s.status === 'completed'
                              ? 'Đã kết thúc'
                              : s.status === 'cancelled'
                                ? 'Đã hủy'
                                : 'Lịch hẹn'}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="mt-3 text-sm text-slate-500">
                        Chưa có lịch hẹn. Phòng chat và cuộc gọi sẽ mở theo lịch tham vấn viên đặt.
                      </p>
                    )}
                    {therapist && (
                      <Link
                        to={`/therapist/schedule?clientId=${encodeURIComponent(client.id)}&courseId=${encodeURIComponent(curriculum.id)}&sessionNumber=${lesson.number}`}
                        className="mt-4 inline-block text-sm font-semibold text-brand-700"
                      >
                        Tạo hoặc xem lịch hẹn →
                      </Link>
                    )}
                  </section>
                  {appointment && (
                    <LearningSessionRoom key={appointment.id} sessionId={appointment.id} />
                  )}
                </>
              )}
              {tab === 'assignments' && (
                <section className="space-y-3 rounded-2xl border bg-white p-6">
                  <h3 className="font-semibold">Bài tập của buổi</h3>
                  {quizzes
                    .filter(
                      (q) => q.courseId === curriculum.id && q.sessionNumber === lesson.number,
                    )
                    .map((q) => (
                      <div key={q.id} className="rounded-xl bg-brand-50 p-4">
                        <p className="font-medium">{q.title}</p>
                        <p className="mt-1 text-sm text-slate-500">
                          {q.status === 'completed' ? 'Đã nộp' : 'Chờ nộp'}
                          {q.score != null ? ` · ${q.score}/${q.maxScore}` : ''}
                        </p>
                        {!therapist && user?.role === 'client' && (
                          <Link
                            className="mt-2 inline-block text-sm text-brand-700"
                            to={`/client/exercises/quiz/${q.id}`}
                          >
                            Mở bài kiểm tra →
                          </Link>
                        )}
                      </div>
                    ))}
                  {assignments
                    .filter((a) => scheduled.some((s) => s.id === a.sessionId))
                    .map((a) => (
                      <div key={a.id} className="rounded-xl bg-slate-50 p-4">
                        <p className="font-medium">{a.title}</p>
                        <p className="mt-1 text-sm text-slate-500">
                          {a.gradeScore != null
                            ? `${a.gradeScore}%`
                            : a.status === 'submitted'
                              ? 'Đã nộp'
                              : 'Chờ hoàn thành'}
                          {a.dueDate ? ` · Hạn ${a.dueDate}` : ''}
                        </p>
                      </div>
                    ))}
                  {!assignments.some((a) => scheduled.some((s) => s.id === a.sessionId)) && (
                    <p className="text-sm text-slate-500">Chưa giao bài cho buổi này.</p>
                  )}
                  {therapist && (
                    <Link
                      className="inline-block text-sm font-semibold text-brand-700"
                      to={`/therapist/assignments?clientId=${encodeURIComponent(client.id)}`}
                    >
                      Giao bài tập →
                    </Link>
                  )}
                </section>
              )}
            </>
          )}
        </main>
      </div>
      {editing && (
        <CourseEditorModal
          open={editing}
          onClose={() => setEditing(false)}
          course={fromCurriculumApi({ ...curriculum, sessions })}
          onSave={async (patch) => {
            await update.mutateAsync({ id: curriculum.id, patch })
            setEditing(false)
          }}
        />
      )}
    </div>
  )
}

function LessonContent({ lesson }) {
  return (
    <div className="space-y-5">
      <section className="rounded-2xl border bg-white p-6 sm:p-8">
        <h3 className="font-semibold">Mục tiêu buổi học</h3>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
          {lesson.objectives.map((o, i) => (
            <li key={i}>{o}</li>
          ))}
        </ul>
      </section>
      <section className="rounded-2xl border bg-white p-6 sm:p-8">
        <h3 className="font-semibold">Các hoạt động điều trị</h3>
        <ol className="mt-4 space-y-3">
          {lesson.agenda.map((a, i) => (
            <li key={i} className="flex gap-4 rounded-xl bg-slate-50 p-4 text-sm">
              <span className="font-semibold text-brand-700">{String(i + 1).padStart(2, '0')}</span>
              <span>{typeof a === 'string' ? a : a.item}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="rounded-2xl border bg-white p-6 sm:p-8">
        <h3 className="mb-5 font-semibold">Giáo án & hướng dẫn</h3>
        {lesson.lessonPlan ? (
          <div
            className="article-content"
            dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(lesson.lessonPlan) }}
          />
        ) : (
          <p className="text-sm text-slate-500">Giáo án đang được chuẩn bị.</p>
        )}
      </section>
      <section className="rounded-2xl border bg-white p-6">
        <h3 className="mb-4 font-semibold">Tài liệu học tập</h3>
        {lesson.materials.map((m) => (
          <a
            key={m.url}
            href={/^https?:\/\//.test(m.url) ? m.url : undefined}
            target="_blank"
            rel="noreferrer"
            className="mb-2 flex items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm text-brand-800"
          >
            <FileText size={17} />
            {m.name}
          </a>
        ))}
        {!lesson.materials.length && (
          <p className="text-sm text-slate-500">Chưa có tài liệu đính kèm.</p>
        )}
      </section>
    </div>
  )
}
