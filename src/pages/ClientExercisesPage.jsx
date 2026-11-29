import { ArrowLeft, ArrowRight, CheckCircle2, FileUp } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui'
import { formatDate } from '@/core/format'
import { LessonWorksheet } from '@/features/curricula/ui/LessonWorksheet'
import { useMyHomework } from '@/features/exercises/data/useMyHomework'

export function ClientExercisesPage({ embedded = false, scopedHomework } = {}) {
  const { homework, isLoading, isError, refetch } = useMyHomework()
  const assignments = scopedHomework ?? homework
  const [selectedId, setSelectedId] = useState(null)
  const selected = assignments.find((item) => item.id === selectedId)
  const completed = assignments.filter((item) =>
    ['submitted', 'graded'].includes(item.status),
  ).length

  if (selected)
    return (
      <div className="space-y-5">
        <Button variant="ghost" className="cursor-pointer" onClick={() => setSelectedId(null)}>
          <ArrowLeft size={16} /> Tất cả bài tập
        </Button>
        <LessonWorksheet key={selected.id} exercise={selected} />
      </div>
    )

  return (
    <div
      className={
        embedded ? 'assignment-workspace' : 'assignment-workspace mx-auto w-full max-w-4xl py-6'
      }
    >
      <header className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
          Thực hành sau buổi trị liệu
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-900">Bài tập của bạn</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Chọn một bài, đọc hướng dẫn rồi tải tệp bài làm lên để gửi tham vấn viên. Bạn có thể xem
          lại bài nộp và phản hồi tại đây.
        </p>
        <p className="mt-4 text-sm text-slate-500">
          {completed}/{assignments.length} bài đã nộp
        </p>
      </header>
      {!scopedHomework && isLoading ? (
        <p role="status" className="py-8">
          Đang tải bài tập…
        </p>
      ) : !scopedHomework && isError ? (
        <div role="alert" className="py-8">
          <p>Không tải được bài tập.</p>
          <Button onClick={() => refetch()}>Thử lại</Button>
        </div>
      ) : assignments.length === 0 ? (
        <div className="py-12 text-center">
          <FileUp className="mx-auto mb-4 h-10 w-10 text-slate-400" aria-hidden="true" />
          <h3 className="font-semibold">Chưa có bài tập được giao</h3>
          <p className="mt-2 text-sm text-slate-500">
            Bài tập và hướng dẫn sẽ xuất hiện khi tham vấn viên giao cho bạn.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200">
          {assignments.map((item) => {
            const submitted = ['submitted', 'graded'].includes(item.status)
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="group flex w-full cursor-pointer items-center gap-4 rounded-lg px-3 py-6 text-left transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 sm:px-5"
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${submitted ? 'bg-emerald-50 text-emerald-700' : 'bg-brand-50 text-brand-700'}`}
                  >
                    {submitted ? <CheckCircle2 size={24} /> : <FileUp size={24} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-slate-900">{item.title}</span>
                    <span className="mt-1 block text-sm text-slate-500">
                      {item.dueDate
                        ? `Hạn nộp: ${formatDate(item.dueDate)}`
                        : 'Không giới hạn hạn nộp'}{' '}
                      ·{' '}
                      {item.status === 'graded'
                        ? 'Đã có phản hồi'
                        : submitted
                          ? 'Đã nộp · Chờ phản hồi'
                          : 'Nộp bài bằng tệp'}
                    </span>
                  </span>
                  <span className="hidden text-sm font-semibold text-brand-700 sm:block">
                    {submitted ? 'Xem bài nộp' : 'Mở bài tập'}
                  </span>
                  <ArrowRight size={18} className="shrink-0 text-brand-700" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
