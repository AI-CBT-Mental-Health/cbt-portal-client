import { Calendar, CheckCircle2, ClipboardCheck, Clock, FileText, Plus } from 'lucide-react'
import { useState } from 'react'

import { withoutBookPages } from '../domain/bookDisplay'

import { AssignedExerciseActions } from './AssignedExerciseActions'
import { AssignmentTiming } from './AssignmentTiming'

import {
  Badge,
  Button,
  Card,
  CardContent,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui'
import { formatDate } from '@/core/format'
import { SubmissionInbox } from '@/features/treatment/ui/SubmissionInbox'

function isGraded(exercise) {
  return exercise.gradeScore != null || exercise.status === 'graded'
}

export function SessionAssignments({
  assignments,
  therapist,
  clientId,
  sessionNumber,
  onAssign,
  editHref,
}) {
  const [activeTab, setActiveTab] = useState('assigned')
  const graded = assignments.filter(isGraded).length
  const submitted = assignments.filter(
    (item) => !isGraded(item) && item.status === 'submitted',
  ).length
  const waiting = assignments.length - graded - submitted
  const summary = [
    { label: 'Đã giao', count: assignments.length, Icon: FileText, color: 'text-slate-600' },
    { label: 'Chờ hoàn thành', count: waiting, Icon: Clock, color: 'text-slate-500' },
    { label: 'Cần chấm', count: submitted, Icon: ClipboardCheck, color: 'text-amber-700' },
    { label: 'Đã chấm', count: graded, Icon: CheckCircle2, color: 'text-emerald-700' },
  ]

  return (
    <section aria-label="Bài tập và chấm điểm của buổi" className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Thực hành · Buổi {sessionNumber}
          </p>
          <h3 className="text-xl font-semibold tracking-tight text-slate-900">
            Bài tập & chấm điểm
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Theo dõi bài đã giao và phản hồi bài làm của thân chủ.
          </p>
        </div>
        {therapist && (
          <Button variant="brand" onClick={onAssign}>
            <Plus size={16} aria-hidden="true" /> Giao bài tập
          </Button>
        )}
      </header>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-5 border-y border-slate-200 py-5 sm:grid-cols-4">
        {summary.map(({ label, count, Icon, color }) => (
          <div key={label}>
            <dt className="flex items-center gap-1.5 text-xs text-slate-500">
              <Icon size={14} aria-hidden="true" />
              {label}
            </dt>
            <dd className={`mt-2 text-2xl font-semibold tabular-nums ${color}`}>
              {count.toLocaleString('vi-VN')}
            </dd>
          </div>
        ))}
      </dl>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList aria-label="Quản lý bài tập của buổi" className="w-full">
          <TabsTrigger value="assigned">
            <FileText size={16} aria-hidden="true" />
            Bài đã giao <Badge variant="outline">{assignments.length}</Badge>
          </TabsTrigger>
          {therapist && (
            <TabsTrigger value="grading">
              <ClipboardCheck size={16} aria-hidden="true" />
              Chấm bài <Badge variant={submitted ? 'warning' : 'outline'}>{submitted}</Badge>
            </TabsTrigger>
          )}
        </TabsList>
        <TabsContent value="assigned" className="mt-5">
          {assignments.length ? (
            <ul aria-label="Bài tập đã giao trong buổi" className="space-y-3">
              {assignments.map((exercise, index) => (
                <li key={exercise.id}>
                  <Card className="overflow-hidden shadow-none">
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold tabular-nums text-slate-500"
                        >
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h4 className="min-w-0 break-words text-base font-semibold text-slate-900">
                              {withoutBookPages(exercise.title)}
                            </h4>
                            {isGraded(exercise) ? (
                              <Badge variant="success">
                                {exercise.gradeScore != null
                                  ? `Đã chấm · ${exercise.gradeScore}/100`
                                  : 'Đã chấm'}
                              </Badge>
                            ) : exercise.status === 'submitted' ? (
                              <Badge variant="warning">Cần chấm</Badge>
                            ) : (
                              <Badge variant="outline">Chờ hoàn thành</Badge>
                            )}
                          </div>
                          {exercise.description && (
                            <p className="line-clamp-2 break-words text-sm leading-relaxed text-slate-500">
                              {withoutBookPages(
                                new DOMParser()
                                  .parseFromString(exercise.description, 'text/html')
                                  .body.textContent.trim(),
                              )}
                            </p>
                          )}
                          <p className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Calendar size={14} aria-hidden="true" />
                            {exercise.dueDate
                              ? `Hạn nộp: ${formatDate(exercise.dueDate)}`
                              : 'Không giới hạn hạn nộp'}
                          </p>
                          <AssignmentTiming exercise={exercise} />
                        </div>
                      </div>
                      {therapist && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                          <span className="text-xs text-slate-400">
                            Bài tập {index + 1} · Buổi {sessionNumber}
                          </span>
                          <AssignedExerciseActions
                            exercise={exercise}
                            editHref={
                              editHref ? editHref(exercise, { sessionNumber, index }) : undefined
                            }
                          />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-10 text-center">
              <FileText size={32} className="mx-auto text-slate-300" aria-hidden="true" />
              <h4 className="mt-4 font-semibold text-slate-900">Buổi này chưa có bài tập</h4>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
                Giao bài thực hành để thân chủ áp dụng nội dung đã học giữa các buổi.
              </p>
              {therapist && (
                <Button variant="outline" className="mt-5" onClick={onAssign}>
                  <Plus size={16} aria-hidden="true" />
                  Giao bài tập đầu tiên
                </Button>
              )}
            </div>
          )}
        </TabsContent>
        {therapist && (
          <TabsContent value="grading" forceMount hidden={activeTab !== 'grading'} className="mt-5">
            <SubmissionInbox clientId={clientId} exerciseIds={assignments.map((item) => item.id)} />
          </TabsContent>
        )}
      </Tabs>
    </section>
  )
}
