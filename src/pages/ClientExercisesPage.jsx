import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { ClientQuizPage } from './ClientQuizPage'

import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { formatDate } from '@/core/format'
import { useMyHomework } from '@/features/exercises/data/useMyHomework'
import { daysUntilDue, dueTone, isActive, isDone } from '@/features/exercises/domain/exercises'
import { NextExerciseHero } from '@/features/exercises/ui/NextExerciseHero'
import { SourceBadge } from '@/features/exercises/ui/SourceBadge'
import { StatusPill } from '@/features/exercises/ui/StatusPill'
import { useHandouts } from '@/features/handouts/data/useHandouts'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'
import { SegmentedControl } from '@/shared/components/SegmentedControl'
import { useGridColumns } from '@/shared/hooks/useGridColumns'

const ID_PREFIX = 'exercises'

/** Nhãn tiếng Việt cho slug danh mục; slug lạ giữ nguyên để không mất thông tin. */
const CATEGORY_LABELS = {
  behavioral: 'Hành vi',
  cognitive: 'Nhận thức',
  exposure: 'Đối mặt dần',
  general: 'Chung',
  monitoring: 'Theo dõi',
  orientation: 'Làm quen',
  'problem-solving': 'Giải quyết vấn đề',
  'relapse-prevention': 'Phòng ngừa tái phát',
  relaxation: 'Thư giãn',
  'session-prep': 'Chuẩn bị buổi trị liệu',
}
const categoryLabel = (slug) => CATEGORY_LABELS[slug] ?? slug

function EmptyState({ title, children }) {
  return (
    <div className="cbt-surface px-6 py-12 text-center">
      <p className="text-base font-medium text-slate-900">{title}</p>
      {children ? <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{children}</p> : null}
    </div>
  )
}

/* ──────────── Của tôi ──────────── */
function HomeworkLink({ id, onOpenQuiz, children, ...props }) {
  return onOpenQuiz ? (
    <button type="button" onClick={() => onOpenQuiz(id)} {...props}>
      {children}
    </button>
  ) : (
    <Link to={`/client/exercises/quiz/${encodeURIComponent(id)}`} {...props}>
      {children}
    </Link>
  )
}

function MyExercises({ active, total, done, isLoading, onOpenQuiz }) {
  if (isLoading) {
    return <EmptyState title="Đang tải bài tập của bạn…" />
  }
  if (total === 0) {
    return (
      <EmptyState title="Bạn chưa có bài tập nào cần làm.">
        Bài tập mới sẽ xuất hiện ở đây sau buổi trị liệu tiếp theo.
      </EmptyState>
    )
  }
  const [next, ...rest] = active
  return (
    <div className="space-y-8">
      <NextExerciseHero next={next ?? null} done={done} total={total} />
      {next?.source === 'quiz' && (
        <HomeworkLink id={next.id} onOpenQuiz={onOpenQuiz} className="cbt-action">
          Làm bài kiểm tra: {next.title} →
        </HomeworkLink>
      )}
      {rest.length > 0 && (
        <section aria-labelledby="exercises-rest">
          <h2
            id="exercises-rest"
            className="mb-3 px-1 text-xl font-semibold text-slate-900 sm:text-2xl"
          >
            Sau đó
          </h2>
          <ol
            aria-labelledby="exercises-rest"
            className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden"
            role="list"
          >
            {rest.map((hw) => {
              const days = daysUntilDue(hw.dueDate)
              const overdue = dueTone(days) === 'overdue'
              return (
                <li
                  key={`${hw.source}-${hw.id}`}
                  className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-[15px] font-semibold text-slate-900">
                        {hw.title}
                      </h3>
                      <SourceBadge source={hw.source} />
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600">
                      {typeof hw.sessionNumber === 'number' ? `Buổi ${hw.sessionNumber} · ` : ''}
                      {hw.dueDate ? (
                        <span className={overdue ? 'font-medium text-rose-700' : undefined}>
                          {overdue ? 'Quá hạn ' : 'Hạn '}
                          {formatDate(hw.dueDate)}
                        </span>
                      ) : (
                        'Không có hạn'
                      )}
                    </p>
                    {hw.source === 'quiz' && (
                      <HomeworkLink
                        id={hw.id}
                        onOpenQuiz={onOpenQuiz}
                        className="mt-2 inline-block text-sm font-medium text-brand-700"
                      >
                        Làm bài kiểm tra →
                      </HomeworkLink>
                    )}
                  </div>
                  <StatusPill status={hw.status} />
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </div>
  )
}

/* ──────────── Thư viện ──────────── */
function Library({ filtered, search, setSearch, category, setCategory, categories, embedded }) {
  /**
   * Số cột HIỆU LỰC của grid — phải khớp CHÍNH XÁC với class grid bên dưới
   * (`sm:grid-cols-2`). `ScrollView` cần biết số cột để chia trang theo HÀNG
   * (không cắt đôi 1 hàng) — nếu không, ranh giới trang rơi giữa hàng → 1
   * trang vẽ 2 card, trang sau vẽ 1 card dở, và các trang dính sát nhau.
   *
   * `sm` = 640px → từ 640px trở lên là 2 cột; dưới 640px là 1 cột.
   */
  const gridColumns = useGridColumns({ sm: 2 })

  const renderHandouts = (handouts, _pageIndex = 0, offset = 0) => (
    <ul className="grid auto-rows-fr items-stretch gap-4 sm:grid-cols-2" role="list">
      {handouts.map((h, i) => (
        <li
          key={h.id}
          className="cbt-surface ed-rise flex min-w-0 flex-col break-words p-5"
          style={{ animationDelay: `${offset + i * 50}ms` }}
        >
          <span className="text-xs font-semibold text-brand-700">{categoryLabel(h.category)}</span>
          <h3 className="mt-2 text-lg font-semibold leading-snug tracking-[-0.01em] text-slate-900">
            {h.title}
          </h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{h.description}</p>
          {h.duration ? <p className="mt-4 text-xs text-slate-500">{h.duration}</p> : null}
        </li>
      ))}
    </ul>
  )

  return (
    <div>
      <p className="mb-4 text-sm leading-relaxed text-slate-600">
        Các mẫu worksheet để tham khảo và tìm ý tưởng thực hành CBT theo danh mục. Đây là danh mục
        mô tả; bài cần làm và nộp cho phiên điều trị nằm ở “Của tôi”.
      </p>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm worksheet"
          aria-label="Tìm worksheet"
          className="h-11 min-w-0 flex-1 rounded-xl border-0 bg-slate-900/[0.06] px-4 text-base text-slate-900 placeholder:text-slate-500 focus:bg-white"
        />
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger
            aria-label="Danh mục"
            className="h-11 rounded-xl border-0 bg-slate-900/[0.06] px-4 text-base text-slate-900 focus:ring-2 focus:ring-brand-600 sm:w-60"
          >
            <SelectValue placeholder="Tất cả danh mục" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c === 'all' ? 'Tất cả danh mục' : categoryLabel(c)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Không tìm thấy worksheet phù hợp.">
          Thử từ khoá khác hoặc chọn lại danh mục.
        </EmptyState>
      ) : embedded ? (
        renderHandouts(filtered)
      ) : (
        <ScrollView
          label="Thư viện worksheet"
          height="min(70vh, 640px)"
          items={filtered}
          columns={gridColumns}
          renderPage={renderHandouts}
        />
      )}
    </div>
  )
}

/* ──────────── Đã nộp ──────────── */
function gradeTone(score) {
  if (score >= 90) return 'text-emerald-700'
  if (score >= 80) return 'text-brand-700'
  return 'text-amber-700'
}

function Submitted({ exercises, isLoading, onOpenQuiz }) {
  if (isLoading) {
    return <EmptyState title="Đang tải…" />
  }
  if (exercises.length === 0) {
    return (
      <EmptyState title="Chưa có bài nào được nộp.">
        Bài đã nộp và nhận xét của tham vấn viên sẽ xuất hiện ở đây.
      </EmptyState>
    )
  }
  return (
    <ol className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
      {exercises.map((ex) => {
        // Bài tập chấm theo điểm (`gradeScore`, có nhận xét); bài kiểm tra chấm
        // theo % (`score`, không có nhận xét). Gộp về 1 trường để hiển thị.
        const score = typeof ex.gradeScore === 'number' ? ex.gradeScore : ex.score
        const hasScore = typeof score === 'number'
        return (
          <li key={`${ex.source}-${ex.id}`} className="flex items-start gap-4 px-4 py-4 sm:px-5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="text-[15px] font-semibold text-slate-900">{ex.title}</h3>
                <SourceBadge source={ex.source} />
                {!hasScore && <StatusPill status={ex.status} />}
              </div>
              <p className="mt-0.5 text-sm text-slate-600">
                {ex.submittedAt ? `Nộp ngày ${formatDate(ex.submittedAt)}` : 'Đã nộp'}
              </p>
              {ex.source === 'quiz' && (
                <HomeworkLink
                  id={ex.id}
                  onOpenQuiz={onOpenQuiz}
                  className="mt-2 inline-block text-sm font-medium text-brand-700"
                >
                  Xem bài kiểm tra: {ex.title} →
                </HomeworkLink>
              )}
              {ex.gradeFeedback ? (
                <p className="mt-3 rounded-2xl bg-slate-900/[0.04] px-4 py-3 text-[15px] leading-relaxed text-slate-700">
                  {ex.gradeFeedback}
                </p>
              ) : null}
            </div>
            {hasScore ? (
              <div className="shrink-0 text-right">
                <div
                  className={`text-3xl font-semibold leading-none tracking-[-0.03em] tabular-nums ${gradeTone(score)}`}
                >
                  {score}
                </div>
                <div className="mt-1 text-xs text-slate-500">/ 100</div>
              </div>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

/**
 * @file ClientExercisesPage — bài tập CBT của client.
 *
 * Nhân vật chính là bài cần làm tiếp theo (`NextExerciseHero`): số ngày còn
 * lại là con số lớn nhất, kèm thanh tiến độ cả liệu trình. Các bài còn lại chỉ
 * là danh sách phụ bên dưới.
 *
 * Ba phần trong một segmented control: "Của tôi" (bài đang cần làm), "Thư viện"
 * (worksheet mẫu có tìm kiếm + lọc), "Đã nộp" (bài đã nộp kèm điểm và nhận xét
 * thật từ tham vấn viên).
 *
 * NGUỒN DỮ LIỆU ĐÃ GỘP: bài được giao đến từ 2 module khác nhau —
 * bài tập (`GET /exercises`) và bài kiểm tra (`GET /quizzes/assignments`).
 * Hook `useMyHomework` chuẩn hoá cả 2 về 1 shape (status + title), nên trang
 * này chỉ làm việc với 1 danh sách. Badge nguồn vẫn giữ để bệnh nhân hiểu
 * đây là 2 loại bài khác nhau nhưng cùng nằm ở chỗ "bài được giao".
 */
export function ClientExercisesPage({ embedded = false, scopedHomework, onOpenQuiz } = {}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const view = ['mine', 'library', 'submitted', 'practice'].includes(searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'mine'
  const setView = (tab) => {
    const next = new URLSearchParams(searchParams)
    next.set('tab', tab)
    setSearchParams(next, { replace: true })
  }
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const { data } = useHandouts()
  const { homework: allHomework, isLoading: homeworkLoading } = useMyHomework()
  const homework = scopedHomework ?? allHomework
  const isLoading = scopedHomework ? false : homeworkLoading

  // Identity ổn định cho các useMemo bên dưới (react-hooks/exhaustive-deps).
  const allHandouts = useMemo(() => data?.handouts || [], [data])

  const active = useMemo(() => homework.filter(isActive), [homework])
  const done = useMemo(
    () =>
      homework
        .filter(isDone)
        .sort(
          (a, b) => new Date(b.submittedAt ?? 0).getTime() - new Date(a.submittedAt ?? 0).getTime(),
        ),
    [homework],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allHandouts.filter(
      (h) =>
        (category === 'all' || h.category === category) &&
        (!q || h.title.toLowerCase().includes(q) || h.description?.toLowerCase().includes(q)),
    )
  }, [allHandouts, search, category])

  const categories = useMemo(
    () => ['all', ...new Set(allHandouts.map((h) => h.category))],
    [allHandouts],
  )

  const options = [
    { id: 'mine', label: 'Của tôi', count: active.length },
    { id: 'library', label: 'Thư viện', count: allHandouts.length },
    { id: 'submitted', label: 'Đã nộp', count: done.length },
    { id: 'practice', label: 'Ôn tập nhanh' },
  ]

  const controls = (
    <SegmentedControl
      options={options}
      value={view}
      onChange={setView}
      ariaLabel="Nhóm bài tập"
      idPrefix={ID_PREFIX}
      className="max-w-md"
    />
  )

  return (
    <div className={embedded ? 'space-y-6' : 'mx-auto w-full max-w-4xl space-y-8 py-6 sm:py-8'}>
      {embedded ? (
        <section className="cbt-surface sticky top-0 z-20 space-y-5 bg-white p-6">
          <div>
            <h3 className="text-xl font-semibold text-slate-900">Bài tập trị liệu</h3>
            <p className="mt-2 text-sm text-slate-600">
              Bài được giao cho buổi này, thư viện thực hành và câu hỏi ôn tập.
            </p>
          </div>
          {controls}
        </section>
      ) : (
        <ClientPageHeader
          title="Bài tập trị liệu"
          description="Luyện tập đều đặn giúp những điều học trong buổi trị liệu thành thói quen."
        >
          {controls}
        </ClientPageHeader>
      )}

      <div
        role="tabpanel"
        id={`${ID_PREFIX}-panel-${view}`}
        aria-labelledby={`${ID_PREFIX}-tab-${view}`}
        className="ed-fade"
        key={view}
      >
        {view === 'mine' && (
          <MyExercises
            onOpenQuiz={onOpenQuiz}
            active={active}
            total={homework.length}
            done={done.length}
            isLoading={isLoading}
          />
        )}
        {view === 'library' && (
          <Library
            embedded={embedded}
            filtered={filtered}
            search={search}
            setSearch={setSearch}
            category={category}
            setCategory={setCategory}
            categories={categories}
          />
        )}
        {view === 'submitted' && (
          <Submitted exercises={done} isLoading={isLoading} onOpenQuiz={onOpenQuiz} />
        )}
        {view === 'practice' && <ClientQuizPage embedded />}
      </div>
    </div>
  )
}
