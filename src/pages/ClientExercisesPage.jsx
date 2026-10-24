import { useMemo, useState } from 'react'

import { Badge } from '@/components/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useMyExercisesList } from '@/features/clinical/data/useMyExercises'
import { useHandouts } from '@/features/handouts/data/useHandouts'

/**
 * @file ClientExercisesPage — editorial library với tabs as filters.
 *
 * Design: 3 sections (Mine / Library / Submitted) như 3 chương của 1 cuốn sổ
 * tay. Tabs dùng underline thay cho card. Library là 1 grid editorial
 * 2-cột (không phải 3-cột dashboard). Submitted hiển thị như 1 bảng điểm
 * có feedback serif.
 */
export function ClientExercisesPage() {
  const [view, setView] = useState('mine')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const { data } = useHandouts()
  const { exercises: myExercises } = useMyExercisesList()
  // useMemo riêng để `allHandouts` có identity ổn định giữa các render —
  // nếu không, dependency của các useMemo bên dưới đổi mỗi lần render
  // (cảnh báo react-hooks/exhaustive-deps).
  const allHandouts = useMemo(() => data?.handouts || [], [data])

  const filtered = useMemo(() => {
    let list = allHandouts
    if (search) {
      list = list.filter(
        (h) =>
          h.title.toLowerCase().includes(search.toLowerCase()) ||
          h.description?.toLowerCase().includes(search.toLowerCase()),
      )
    }
    if (category !== 'all') {
      list = list.filter((h) => h.category === category)
    }
    return list
  }, [allHandouts, search, category])

  const categories = useMemo(
    () => ['all', ...new Set(allHandouts.map((h) => h.category))],
    [allHandouts],
  )

  const TABS = [
    // Tab "Của tôi" lấy count từ API — trước đây hardcode 3 (mock data).
    { id: 'mine', label: 'Của tôi', count: myExercises.length },
    { id: 'library', label: 'Thư viện', count: allHandouts.length },
    { id: 'submitted', label: 'Đã nộp', count: 5 },
  ]

  return (
    <div className="relative">
      <style>{`
        @keyframes ed-rise {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ed-fade {
          from { opacity: 0; } to { opacity: 1; }
        }
        .ed-rise { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade { animation: ed-fade 0.6s ease-out both; }
      `}</style>

      <div className="mx-auto max-w-5xl">
        {/* ─── Editorial header ─── */}
        <section className="ed-rise pb-8">
          <div className="mb-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
            <span className="h-px w-6 bg-slate-400" />
            <span>Thực hành · {allHandouts.length} worksheet</span>
          </div>

          <h1
            className="text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Bài tập
            <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
              {' '}
              CBT
            </em>.
          </h1>

          <p
            className="ed-fade mt-5 max-w-2xl text-[15px] leading-relaxed text-slate-600"
            style={{ animationDelay: '180ms' }}
          >
            Worksheets, audio hướng dẫn và templates để bạn luyện tập hàng ngày.
          </p>
        </section>

        {/* ─── Tabs (editorial underline) ─── */}
        <nav className="ed-fade mb-8 flex gap-6 border-b border-slate-200" style={{ animationDelay: '220ms' }}>
          {TABS.map((t) => {
            const active = view === t.id
            return (
              <button
                key={t.id}
                onClick={() => setView(t.id)}
                className={`relative -mb-px flex items-center gap-2 border-b-2 px-1 py-3 text-[14px] font-medium transition ${
                  active
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {t.label}
                <span
                  className={`tabular-nums text-[11px] ${
                    active ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            )
          })}
        </nav>

        {/* ─── Content theo view ─── */}
        {view === 'mine' && <MyHandouts />}
        {view === 'library' && (
          <Library
            filtered={filtered}
            search={search}
            setSearch={setSearch}
            category={category}
            setCategory={setCategory}
            categories={categories}
          />
        )}
        {view === 'submitted' && <Submitted />}
      </div>
    </div>
  )
}

/* ──────────── Mine ──────────── */
function MyHandouts() {
  // Trước đây tab này render 3 bài tập hardcode (mock data) — đã chuyển sang
  // lấy từ BE qua `useMyExercisesList()`. Server tự ép `clientId = req.user.id`
  // cho role client và gắn `sessionNumber` (số buổi) từ bảng
  // `curriculum_sessions`.
  const { exercises, isLoading } = useMyExercisesList()

  if (isLoading) {
    return (
      <div className="ed-fade py-12 text-center text-[14px] text-slate-500">
        Đang tải bài tập của bạn…
      </div>
    )
  }

  if (exercises.length === 0) {
    return (
      <div className="ed-fade border-t border-slate-200 py-16 text-center">
        <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-400">
          Trống
        </div>
        <p className="mt-3 text-[15px] text-slate-600">
          Bạn chưa có bài tập nào được giao. Hãy quay lại sau buổi trị liệu tiếp theo.
        </p>
      </div>
    )
  }

  return (
    <ol className="ed-fade border-t border-slate-200" style={{ animationDelay: '260ms' }}>
      {exercises.map((hw, i) => {
        const isInProgress = hw.status === 'in_progress'
        const isAssigned = hw.status === 'assigned'
        const statusLabel =
          hw.status === 'in_progress'
            ? 'Đang làm'
            : hw.status === 'assigned'
              ? 'Mới'
              : hw.status === 'submitted'
                ? 'Đã nộp'
                : hw.status === 'graded'
                  ? 'Đã chấm'
                  : hw.status
        // Format dueDate: BE trả về 'YYYY-MM-DD' (date column) hoặc ISO datetime.
        // Cắt lấy phần date nếu là datetime.
        const dueDisplay = hw.dueDate
          ? hw.dueDate.length >= 10
            ? hw.dueDate.slice(0, 10)
            : hw.dueDate
          : '—'
        return (
          <li
            key={hw.id}
            className="ed-rise border-b border-slate-200"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="grid gap-4 py-6 sm:grid-cols-12 sm:items-center sm:gap-6">
              {/* Status bar */}
              <div className="flex items-center gap-3 sm:col-span-2">
                <div
                  className="hidden h-12 w-1 sm:block"
                  style={{ backgroundColor: isInProgress ? '#0891b2' : isAssigned ? '#059669' : '#94a3b8' }}
                  aria-hidden="true"
                />
                <div>
                  <div
                    className="text-[10px] font-medium uppercase tracking-[0.2em]"
                    style={{ color: isInProgress ? '#0891b2' : isAssigned ? '#059669' : '#64748b' }}
                  >
                    {statusLabel}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {typeof hw.sessionNumber === 'number'
                      ? `Buổi ${hw.sessionNumber}`
                      : '—'}
                  </div>
                </div>
              </div>

              {/* Title + due */}
              <div className="sm:col-span-7">
                <h3
                  className="text-[20px] font-medium leading-tight text-slate-900"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {hw.title}
                </h3>
                <p className="mt-1 text-[13px] text-slate-500">
                  Hạn: <span className="text-slate-700">{dueDisplay}</span>
                </p>
              </div>

              {/* CTA */}
              <div className="sm:col-span-3 sm:text-right">
                <button
                  type="button"
                  className="group inline-flex items-center gap-1 border-b-2 border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
                >
                  Mở bài tập
                  <svg
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  >
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </button>
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/* ──────────── Library ──────────── */
function Library({ filtered, search, setSearch, category, setCategory, categories }) {
  return (
    <section>
      {/* Search + filter bar (editorial underline) */}
      <div
        className="ed-fade mb-6 flex flex-wrap items-baseline gap-4 border-b border-slate-200 pb-4"
        style={{ animationDelay: '260ms' }}
      >
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm worksheet…"
          className="min-w-[240px] flex-1 border-0 border-b-2 border-slate-200 bg-transparent px-0 py-1.5 text-[15px] text-slate-900 placeholder:text-slate-300 focus:border-slate-900 focus:outline-none focus:ring-0"
        />
        <Select
          value={category}
          onValueChange={setCategory}
        >
          <SelectTrigger
            className="h-auto w-auto min-w-[180px] rounded-none border-0 border-b-2 border-slate-200 bg-transparent px-0 py-1.5 text-[14px] text-slate-700 focus:border-slate-900 focus:ring-0 data-[placeholder]:text-slate-400"
          >
            <SelectValue placeholder="Tất cả danh mục" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c === 'all' ? 'Tất cả danh mục' : c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-[14px] text-slate-500">
          Không tìm thấy worksheet phù hợp.
        </p>
      ) : (
        <ol className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {filtered.map((h, i) => (
            <li
              key={h.id}
              className="ed-rise border-b border-slate-100 pb-6"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">
                {h.category}
              </div>
              <h3
                className="mt-2 text-[20px] font-medium leading-tight text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {h.title}
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-slate-600">
                {h.description}
              </p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-[12px] text-slate-400">{h.duration}</span>
                <button
                  type="button"
                  className="group inline-flex items-center gap-1 text-[13px] font-medium text-slate-900 transition hover:gap-2 hover:text-brand-700"
                >
                  Mở worksheet
                  <svg
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  >
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/* ──────────── Submitted ──────────── */
function Submitted() {
  const SUBMITTED = [
    {
      id: 1,
      title: 'Thought Record 3-cột (Buổi 3)',
      submittedAt: '2026-10-01',
      score: 85,
      feedback:
        'Hoàn thành tốt, đã nhận diện được Hot Thought. Cố gắng dùng Socratic questions sâu hơn.',
    },
    {
      id: 2,
      title: 'Activities Checklist',
      submittedAt: '2026-09-30',
      score: 90,
      feedback: 'Đã chọn 12 hoạt động đa dạng. Tốt!',
    },
    {
      id: 3,
      title: 'Cognitive Model Worksheet',
      submittedAt: '2026-09-25',
      score: 80,
      feedback: 'Hiểu đúng mô hình CBT cơ bản.',
    },
    {
      id: 4,
      title: 'Bridging Sessions Buổi 1',
      submittedAt: '2026-09-17',
      score: 95,
      feedback: 'Xuất sắc!',
    },
    {
      id: 5,
      title: 'Rating Moods Tuần 1',
      submittedAt: '2026-09-20',
      score: 75,
      feedback: 'Cần thường xuyên đánh giá hơn để theo dõi trend.',
    },
  ]

  return (
    <ol className="ed-fade border-t border-slate-200" style={{ animationDelay: '260ms' }}>
      {SUBMITTED.map((s, i) => {
        const scoreTone = s.score >= 90 ? '#059669' : s.score >= 80 ? '#0891b2' : '#d97706'
        return (
          <li
            key={s.id}
            className="ed-rise border-b border-slate-200"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="grid gap-6 py-6 sm:grid-cols-12 sm:items-start sm:gap-8">
              {/* Score */}
              <div className="sm:col-span-2">
                <div
                  className="text-[36px] font-medium leading-none tabular-nums"
                  style={{ fontFamily: 'var(--font-serif)', color: scoreTone }}
                >
                  {s.score}
                </div>
                <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-slate-400">
                  / 100
                </div>
              </div>

              {/* Title + feedback */}
              <div className="sm:col-span-10">
                <h3
                  className="text-[20px] font-medium leading-tight text-slate-900"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {s.title}
                </h3>
                <p className="mt-1 text-[12px] text-slate-500">
                  Nộp ngày {s.submittedAt}
                </p>
                {s.feedback && (
                  <blockquote
                    className="mt-4 border-l-2 border-slate-200 pl-4 text-[15px] leading-relaxed text-slate-700"
                    style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}
                  >
                    "{s.feedback}"
                  </blockquote>
                )}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
