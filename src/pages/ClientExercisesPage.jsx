import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  LayoutGrid,
  ListChecks,
  Search,
  Sparkles,
} from 'lucide-react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  DecorativeBlob,
  Input,
  SectionHeading,
  Select,
} from '@/components/ui'
import { useHandouts } from '@/features/handouts/data/useHandouts'

/**
 * @file ClientExercisesPage — 3 views: Mine | Library | Submitted.
 * Library liệt kê 17+ handouts từ PDF, filter theo category.
 * Mine là homework assigned từ therapist.
 * Submitted là homework đã nộp + điểm.
 */
export function ClientExercisesPage() {
  const [view, setView] = useState('mine')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const { data } = useHandouts()
  const allHandouts = data?.handouts || []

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

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Thực hành</h6>
        <h4>Bài tập <em>CBT</em></h4>
        <p>Worksheets, audio hướng dẫn và templates để bạn luyện tập hàng ngày.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--color-border)]">
        {[
          { id: 'mine', label: 'Của tôi', icon: ListChecks, count: 3 },
          { id: 'library', label: 'Thư viện', icon: Library, count: allHandouts.length },
          { id: 'submitted', label: 'Đã nộp', icon: CheckCircle2, count: 5 },
        ].map((t) => {
          const Icon = t.icon
          const active = view === t.id
          return (
            <button
              key={t.id}
              onClick={() => setView(t.id)}
              className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${
                active
                  ? 'border-brand-500 text-brand-700'
                  : 'border-transparent text-[var(--color-muted)] hover:text-brand-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
              <Badge variant="info" className="ml-1">
                {t.count}
              </Badge>
            </button>
          )
        })}
      </div>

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
  )
}

function MyHandouts() {
  const MINE = [
    {
      id: 'tr-7col-week1',
      handoutId: 'thought-record-7col',
      title: 'Thought Record 7-cột (Buổi 4)',
      due: '2026-10-14',
      status: 'in_progress',
      sessionNumber: 4,
    },
    {
      id: 'mood-week2',
      handoutId: 'mood-monitoring-chart',
      title: 'Mood Monitoring Chart tuần 2',
      due: '2026-10-14',
      status: 'in_progress',
      sessionNumber: 4,
    },
    {
      id: 'abc-week1',
      handoutId: 'abc-functional',
      title: 'ABC Functional Analysis',
      due: '2026-10-21',
      status: 'new',
      sessionNumber: 5,
    },
  ]

  return (
    <div className="cbt-stagger space-y-3">
      {MINE.map((hw) => (
        <Card key={hw.id} interactive>
          <CardContent className="flex flex-wrap items-center gap-4 p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              <FileText className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="truncate font-bold">{hw.title}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Hạn: {hw.due}
                </span>
                <span>Buổi {hw.sessionNumber}</span>
              </div>
            </div>
            <div>
              {hw.status === 'in_progress' && <Badge variant="info">Đang làm</Badge>}
              {hw.status === 'new' && <Badge variant="brand">Mới</Badge>}
            </div>
            <Button variant="brand" size="sm">
              Mở bài tập <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function Library({ filtered, search, setSearch, category, setCategory, categories }) {
  return (
    <>
      <Card>
        <CardContent className="flex flex-wrap gap-2 p-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
            <Input
              placeholder="Tìm handout..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'Tất cả danh mục' : c}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((h) => (
          <Card key={h.id} interactive className="overflow-hidden">
            <CardContent className="space-y-2 p-4">
              <Badge variant="info">{h.category}</Badge>
              <h3 className="text-base font-bold leading-tight">{h.title}</h3>
              <p className="line-clamp-2 text-sm text-[var(--color-muted)]">
                {h.description}
              </p>
              <div className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
                <Clock className="h-3 w-3" />
                {h.duration}
              </div>
              <Button variant="outline" size="sm" className="w-full">
                <Sparkles className="h-3 w-3" /> Mở worksheet
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-center text-[var(--color-muted)]">
          Không tìm thấy handout phù hợp.
        </p>
      )}
    </>
  )
}

function Submitted() {
  const SUBMITTED = [
    {
      id: 1,
      title: 'Thought Record 3-cột (Buổi 3)',
      submittedAt: '2026-10-01',
      score: 85,
      feedback: 'Hoàn thành tốt, đã nhận diện được Hot Thought. Cố gắng dùng Socratic questions sâu hơn.',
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
    <div className="cbt-stagger space-y-3">
      {SUBMITTED.map((s) => (
        <Card key={s.id}>
          <CardContent className="flex flex-wrap items-center gap-4 p-4">
            <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-500" />
            <div className="flex-1 min-w-0">
              <h3 className="font-bold">{s.title}</h3>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                Nộp ngày {s.submittedAt}
              </p>
              {s.feedback && (
                <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs italic text-emerald-800">
                  💬 {s.feedback}
                </p>
              )}
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-emerald-600">{s.score}/100</div>
              <Badge variant="success">Đã chấm</Badge>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}