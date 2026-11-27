import { useQueryClient } from '@tanstack/react-query'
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
import { LessonWorksheet } from './LessonWorksheet'
import { CancellationInfo } from './ProgramCatalog'

import { CourseEditorModal } from '@/components/curriculum/course-editor-modal'
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { Progress } from '@/components/ui/progress'
import { apiFetch } from '@/core/http/httpClient'
import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'
import { mergeHomework } from '@/features/exercises/domain/homeworkNormalize'
import { useAssignQuiz, useCreateQuiz } from '@/features/quiz/data/useQuizzes'
import { toQuizApiBody } from '@/features/quiz/domain/quizSchema'
import { QuizBuilder } from '@/features/quiz/ui/QuizBuilder'
import { SubmissionInbox } from '@/features/treatment/ui/SubmissionInbox'
import { ClientExercisesPage } from '@/pages/ClientExercisesPage'
import { ClientQuizAttemptPage } from '@/pages/ClientQuizAttemptPage'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'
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
  const [searchParams, setSearchParams] = useSearchParams()
  const number = Number(searchParams.get('sessionNumber')) || null
  const showLesson = number !== null
  const [tab, setTab] = useState(() =>
    ['mine', 'library', 'submitted', 'practice'].includes(searchParams.get('tab'))
      ? 'assignments'
      : 'content',
  )
  const [attemptId, setAttemptId] = useState(() => {
    const id = searchParams.get('assignmentId')
    return quizzes.some(
      (q) =>
        q.id === id &&
        q.courseId === curriculum.id &&
        q.sessionNumber === (Number(searchParams.get('sessionNumber')) || sessions[0]?.number),
    )
      ? id
      : null
  })
  const [composing, setComposing] = useState(false)
  const [dueDate, setDueDate] = useState('')
  const [allowLateSubmission, setAllowLateSubmission] = useState(false)
  const [assignmentError, setAssignmentError] = useState('')
  const [worksheetTitle, setWorksheetTitle] = useState('')
  const [worksheetDescription, setWorksheetDescription] = useState('')
  const [assigning, setAssigning] = useState(false)
  const createQuiz = useCreateQuiz()
  const assignQuiz = useAssignQuiz()
  const cache = useQueryClient()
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
  const sessionAssignments = assignments.filter((a) => scheduled.some((s) => s.id === a.sessionId))
  const sessionQuizzes = quizzes.filter(
    (q) => q.courseId === curriculum.id && q.sessionNumber === lesson?.number,
  )
  const homework = mergeHomework(sessionAssignments, sessionQuizzes)
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 py-6 sm:py-8">
      <Link
        to={showLesson ? `${base}/courses/${encodeURIComponent(curriculum.id)}` : base}
        className="inline-flex items-center gap-2 text-sm text-slate-500"
      >
        <ArrowLeft size={16} />{' '}
        {showLesson
          ? 'Nội dung chương trình'
          : therapist
            ? `Các chương trình · ${client?.nickname || ''}`
            : 'Các chương trình'}
      </Link>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <ClientPageHeader title={curriculum.title} description={curriculum.summary} />
          {canEdit && (
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil size={16} /> Chỉnh sửa chương trình
            </Button>
          )}
        </div>
        <div className="cbt-surface p-5">
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <BookOpen size={17} />
            <span>{sessions.length} buổi</span>
            <span>·</span>
            <span>{enrollment.progress}% hoàn thành</span>
          </div>
          <Progress
            className="mt-4 h-1.5"
            value={enrollment.progress}
            aria-label="Tiến độ chương trình"
          />
        </div>
      </div>
      <CancellationInfo enrollment={enrollment} />
      {enrollment.cancelledAt && (
        <section className="cbt-surface p-5">
          <h2 className="font-semibold">Lịch hẹn đã hủy</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            {appointments
              .filter((a) => a.status === 'cancelled')
              .map((a) => (
                <li key={a.id}>
                  Buổi {a.sessionNumber} · {new Date(a.scheduledAt).toLocaleString('vi-VN')}
                </li>
              ))}
          </ul>
        </section>
      )}
      <div>
        {!showLesson && (
          <section className="cbt-surface overflow-hidden">
            <h2 className="border-b border-brand-200 p-5 text-sm font-semibold">
              Nội dung chương trình
            </h2>
            <ol
              role="region"
              aria-label="Danh sách phiên điều trị"
              tabIndex={0}
              className="max-h-[min(70dvh,640px)] divide-y divide-slate-100 overflow-y-auto overscroll-contain ed-scroll-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600"
            >
              {sessions.map((s, i) => (
                <li key={s.number}>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchParams({ sessionNumber: String(s.number) })
                      setAttemptId(null)
                      setComposing(false)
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
          </section>
        )}
        {showLesson && (
          <main className="min-w-0 space-y-5">
            {!lesson ? (
              <p>Chương trình chưa có nội dung.</p>
            ) : (
              <>
                <section className="cbt-surface p-6 sm:p-8">
                  <p className="text-xs font-semibold tracking-widest text-brand-700">
                    Buổi {lesson.number}
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight">{lesson.title}</h2>
                  <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                    <Clock size={15} /> {lesson.durationMin || curriculum.sessionDurationMin} phút
                  </p>
                  <div
                    className="mt-6 flex flex-wrap gap-2 border-t border-slate-900/[0.06] pt-5"
                    role="group"
                    aria-label="Nội dung buổi"
                  >
                    {[
                      ['content', 'Nội dung trị liệu', FileText],
                      ['room', 'Phòng phiên', MessageCircle],
                      ['assignments', 'Bài tập trị liệu', BookOpen],
                    ].map(([id, label, Icon]) => (
                      <Button
                        variant="ghost"
                        key={id}
                        onClick={() => setTab(id)}
                        aria-pressed={tab === id}
                        className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-brand-600 ${tab === id ? 'bg-brand-50 text-brand-800' : 'text-slate-500 hover:bg-slate-50'}`}
                      >
                        <Icon size={16} />
                        {label}
                      </Button>
                    ))}
                  </div>
                </section>
                {tab === 'content' && <LessonContent lesson={lesson} />}
                {tab === 'room' && (
                  <>
                    <section className="cbt-surface p-5">
                      <h3 className="flex items-center gap-2 font-semibold">
                        <Calendar size={17} /> Lịch hẹn của buổi
                      </h3>
                      {scheduled.length ? (
                        <Select value={appointment?.id || ''} onValueChange={setAppointmentId}>
                          <SelectTrigger
                            aria-label="Chọn lịch hẹn"
                            className="mt-3 min-h-12 rounded-xl bg-slate-50/80 text-left font-medium transition-colors active:bg-slate-100 motion-reduce:transition-none"
                          >
                            <SelectValue placeholder="Chọn lịch hẹn" />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl shadow-lg origin-[var(--radix-select-content-transform-origin)] motion-reduce:animate-none">
                            {scheduled.map((s) => (
                              <SelectItem key={s.id} value={s.id} className="min-h-11 rounded-lg">
                                {new Date(s.scheduledAt).toLocaleString('vi-VN')} ·{' '}
                                {s.status === 'completed'
                                  ? 'Đã kết thúc'
                                  : s.status === 'cancelled'
                                    ? 'Đã hủy'
                                    : 'Lịch hẹn'}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <p className="mt-3 text-sm text-slate-500">
                          Chưa có lịch hẹn. Phòng chat và cuộc gọi sẽ mở theo lịch tham vấn viên
                          đặt.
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
                    {appointment &&
                      (user?.role === 'supervisor' ? (
                        <Link
                          className="cbt-surface block p-5 font-semibold text-brand-700"
                          to={`/supervisor/sessions/${encodeURIComponent(appointment.id)}`}
                        >
                          Thẩm tra chat, cuộc gọi và bản ghi của phiên →
                        </Link>
                      ) : (
                        <LearningSessionRoom key={appointment.id} sessionId={appointment.id} />
                      ))}
                  </>
                )}
                {tab === 'assignments' && user?.role === 'client' && !therapist ? (
                  attemptId ? (
                    <ClientQuizAttemptPage
                      key={attemptId}
                      assignmentId={attemptId}
                      onBack={() => setAttemptId(null)}
                    />
                  ) : (
                    <div
                      role="region"
                      aria-label="Bài tập trị liệu của phiên"
                      tabIndex={0}
                      className="min-h-0 max-h-[min(70dvh,720px)] space-y-5 overflow-y-auto overscroll-contain rounded-2xl ed-scroll-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600"
                    >
                      <ClientExercisesPage
                        key={`${curriculum.id}-${lesson.number}`}
                        embedded
                        scopedHomework={homework}
                        onOpenQuiz={setAttemptId}
                      />
                      {sessionAssignments.map((exercise) => (
                        <LessonWorksheet key={exercise.id} exercise={exercise} />
                      ))}
                    </div>
                  )
                ) : tab === 'assignments' ? (
                  <section className="space-y-3 cbt-surface p-6">
                    <h3 className="font-semibold">Bài tập & chấm điểm của buổi</h3>
                    {therapist && (
                      <SubmissionInbox
                        key={`${curriculum.id}-${lesson.number}`}
                        clientId={client.id}
                        exerciseIds={sessionAssignments.map((a) => a.id)}
                      />
                    )}
                    {quizzes
                      .filter(
                        (q) => q.courseId === curriculum.id && q.sessionNumber === lesson.number,
                      )
                      .map((q) => (
                        <div key={q.id} className="rounded-xl bg-brand-50 p-4">
                          <p className="font-medium">{q.title}</p>
                          {q.dueDate && (
                            <p className="mt-1 text-sm text-slate-600">
                              Hạn nộp: {new Date(q.dueDate).toLocaleString('vi-VN')} ·{' '}
                              {q.allowLateSubmission === false
                                ? 'Không cho phép nộp trễ'
                                : 'Cho phép nộp trễ'}
                            </p>
                          )}
                          <p className="mt-1 text-sm text-slate-500">
                            {q.status === 'completed' ? 'Đã nộp' : 'Chờ nộp'}
                            {q.score != null ? ` · ${q.score}/${q.maxScore}` : ''}
                          </p>
                          {!therapist && user?.role === 'client' && (
                            <button
                              type="button"
                              className="mt-2 inline-block text-sm text-brand-700"
                              onClick={() => setAttemptId(q.id)}
                            >
                              Mở bài kiểm tra →
                            </button>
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
                      <div className="space-y-4 border-t pt-4">
                        <Button variant="brand" onClick={() => setComposing(!composing)}>
                          {composing ? 'Đóng soạn bài' : 'Giao bài tập'}
                        </Button>
                        {composing && (
                          <>
                            <label className="block text-sm font-medium">
                              Hạn nộp (để trống nếu không giới hạn)
                              <input
                                type="datetime-local"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                className="mt-2 block rounded-xl border p-3"
                              />
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={allowLateSubmission}
                                onChange={(e) => setAllowLateSubmission(e.target.checked)}
                              />{' '}
                              Cho phép nộp trễ
                            </label>
                            {assignmentError && (
                              <p role="alert" className="text-sm text-red-600">
                                {assignmentError}
                              </p>
                            )}
                            <div className="space-y-3 rounded-xl border p-4">
                              <h4 className="font-semibold">Bài tập tự luận</h4>
                              <p className="text-sm text-slate-500">
                                Hạn nộp bài tự luận tính đến 23:59 ngày đã chọn (giờ Việt Nam).
                              </p>
                              <label className="block text-sm">
                                Tên bài tập
                                <input
                                  className="mt-1 w-full rounded-lg border p-2"
                                  value={worksheetTitle}
                                  onChange={(e) => setWorksheetTitle(e.target.value)}
                                />
                              </label>
                              <label className="block text-sm">
                                Hướng dẫn làm bài
                                <textarea
                                  className="mt-1 min-h-24 w-full rounded-lg border p-2"
                                  value={worksheetDescription}
                                  onChange={(e) => setWorksheetDescription(e.target.value)}
                                />
                              </label>
                              <Button
                                disabled={!worksheetTitle.trim() || !appointment || assigning}
                                onClick={async () => {
                                  setAssigning(true)
                                  setAssignmentError('')
                                  try {
                                    await apiFetch('/exercises', {
                                      method: 'POST',
                                      body: {
                                        clientId: client.id,
                                        title: worksheetTitle,
                                        description: worksheetDescription,
                                        sessionId: appointment.id,
                                        dueDate: dueDate ? dueDate.slice(0, 10) : null,
                                        allowLateSubmission,
                                      },
                                    })
                                    await cache.invalidateQueries({ queryKey: ['learning'] })
                                    setComposing(false)
                                    setWorksheetTitle('')
                                    setWorksheetDescription('')
                                  } catch (error) {
                                    setAssignmentError(error.message)
                                  } finally {
                                    setAssigning(false)
                                  }
                                }}
                              >
                                {assigning ? 'Đang giao…' : 'Giao bài tự luận'}
                              </Button>
                              {!appointment && (
                                <p className="text-sm text-slate-500">
                                  Tạo lịch hẹn của buổi để giao bài tự luận. Bạn vẫn có thể giao bài
                                  kiểm tra bên dưới.
                                </p>
                              )}
                            </div>
                            <fieldset disabled={createQuiz.isPending || assignQuiz.isPending}>
                              <QuizBuilder
                                courseContext={{ courseId: curriculum.id, title: curriculum.title }}
                                onAssign={async (quiz) => {
                                  setAssignmentError('')
                                  try {
                                    const created = await createQuiz.mutateAsync(
                                      toQuizApiBody(quiz),
                                    )
                                    await assignQuiz.mutateAsync({
                                      quizId: created.id,
                                      clientIds: [client.id],
                                      courseId: curriculum.id,
                                      sessionId: lesson.number,
                                      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
                                      allowLateSubmission,
                                    })
                                    await cache.invalidateQueries({ queryKey: ['learning'] })
                                    setComposing(false)
                                  } catch (error) {
                                    setAssignmentError(error.message || 'Không giao được bài tập.')
                                  }
                                }}
                              />
                            </fieldset>
                          </>
                        )}
                      </div>
                    )}
                  </section>
                ) : null}
              </>
            )}
          </main>
        )}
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
      <section className="cbt-surface p-6 sm:p-8">
        <h3 className="font-semibold">Mục tiêu phiên điều trị</h3>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
          {lesson.objectives.map((o, i) => (
            <li key={i}>{o}</li>
          ))}
        </ul>
      </section>
      <section className="cbt-surface p-6 sm:p-8">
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
      <section className="cbt-surface p-6 sm:p-8">
        <h3 className="mb-5 font-semibold">Kế hoạch can thiệp & hướng dẫn</h3>
        {lesson.lessonPlan ? (
          <div
            className="article-content"
            dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(lesson.lessonPlan) }}
          />
        ) : (
          <p className="text-sm text-slate-500">Kế hoạch can thiệp đang được chuẩn bị.</p>
        )}
      </section>
      <section className="cbt-surface p-6">
        <h3 className="mb-4 font-semibold">Tài liệu trị liệu</h3>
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
