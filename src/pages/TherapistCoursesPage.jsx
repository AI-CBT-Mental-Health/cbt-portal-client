import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  Users,
} from 'lucide-react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  DecorativeBlob,
  Input,
  SectionHeading,
  Textarea,
} from '@/components/ui'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import { useHandouts } from '@/features/handouts/data/useHandouts'
import { useMyCoursesStore } from '@/stores/myCoursesStore'

/**
 * @file TherapistCoursesPage — 3 tabs: Library | My Courses | Builder.
 * Library: 3 sample curricula (Depression, Anxiety, Panic/PTSD) từ PDF.
 * My Courses: counselor's own published curricula (cloned từ Library).
 * Builder: tạo/sửa curriculum mới.
 */
export function TherapistCoursesPage() {
  const [tab, setTab] = useState('library')
  const { data: curriculaData } = useCurricula()
  const { data: handoutsData } = useHandouts()
  const myCourses = useMyCoursesStore((s) => s.myCourses)

  const library = curriculaData?.curricula || []
  const handouts = handoutsData?.handouts || []

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Đào tạo</h6>
        <h4>Khóa học <em>của tôi</em></h4>
        <p>Quản lý curriculum, tạo khóa học mới từ 3 mẫu chuẩn từ Brief CBT Provider Guide.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--color-border)]">
        {[
          { id: 'library', label: 'Thư viện mẫu', icon: Layers, count: library.length },
          { id: 'mine', label: 'Khóa học của tôi', icon: BookOpen, count: myCourses.length },
          { id: 'builder', label: 'Tạo mới', icon: Plus },
        ].map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${
                active
                  ? 'border-brand-500 text-brand-700'
                  : 'border-transparent text-[var(--color-muted)] hover:text-brand-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
              {t.count != null && (
                <Badge variant="info" className="ml-1">
                  {t.count}
                </Badge>
              )}
            </button>
          )
        })}
      </div>

      {tab === 'library' && <LibraryTab library={library} />}
      {tab === 'mine' && <MyCoursesTab myCourses={myCourses} />}
      {tab === 'builder' && <BuilderTab library={library} handouts={handouts} />}
    </div>
  )
}

function LibraryTab({ library }) {
  return (
    <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {library.map((c) => (
        <Card key={c.id} interactive className="overflow-hidden">
          <div className="h-1.5 bg-eduwell" />
          <CardContent className="space-y-3 p-5">
            <Badge variant="info">{c.shortTitle || c.title}</Badge>
            <h3 className="text-base font-bold leading-tight">{c.title}</h3>
            <p className="line-clamp-3 text-sm text-[var(--color-muted)]">{c.summary}</p>
            <div className="flex flex-wrap gap-1.5">
              {c.targetSpecialty?.slice(0, 3).map((s) => (
                <Badge key={s} variant="brand">
                  {s}
                </Badge>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 border-t pt-3 text-xs">
              <div>
                <div className="text-[var(--color-muted)]">Buổi</div>
                <div className="font-bold text-brand-700">{c.sessionCount}</div>
              </div>
              <div>
                <div className="text-[var(--color-muted)]">Phút/buổi</div>
                <div className="font-bold text-brand-700">{c.sessionDurationMin}</div>
              </div>
              <div>
                <div className="text-[var(--color-muted)]">Max</div>
                <div className="font-bold text-brand-700">{c.maxSeverity}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
              <Clock className="h-3 w-3" />
              Nguồn: {c.source}
            </div>
            <Link
              to={`/therapist/courses/${c.id}`}
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:gap-2 hover:text-brand-700"
            >
              Xem chi tiết <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function MyCoursesTab({ myCourses }) {
  const removeMyCourse = useMyCoursesStore((s) => s.remove)

  if (myCourses.length === 0) {
    return (
      <Card>
        <CardContent className="space-y-3 p-8 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-[var(--color-muted)]" />
          <h3 className="text-base font-bold">Chưa có khóa học nào của tôi</h3>
          <p className="text-sm text-[var(--color-muted)]">
            Vào <strong>Thư viện mẫu</strong> và bấm <strong>Clone về của tôi</strong> trên curriculum
            bạn muốn dùng, hoặc tạo mới ở tab <strong>Tạo mới</strong>.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="cbt-stagger grid gap-4 md:grid-cols-2">
      {myCourses.map((c) => (
        <Card key={c.id} interactive className="group overflow-hidden">
          <div className="h-1.5 bg-eduwell" />
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <Badge variant={c.status === 'active' ? 'success' : 'info'} className="mb-2">
                  {c.status === 'active' ? 'Đang mở' : 'Bản nháp'}
                </Badge>
                <h3 className="text-lg font-bold">{c.title}</h3>
                {c.clonedFromId && (
                  <p className="mt-1 text-xs text-[var(--color-muted)]">
                    Clone từ: {c.clonedFromId}
                  </p>
                )}
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand transition-transform duration-200 group-hover:scale-110">
                <BookOpen className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm text-[var(--color-muted)]">
              <Users className="h-4 w-4" /> {c.students ?? 0} học viên
            </div>
            {c.progress != null && (
              <div className="mt-3">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--color-muted)]">Tiến độ trung bình</span>
                  <span className="font-bold text-brand-600">{c.progress}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-brand-50">
                  <div className="h-full rounded-full bg-eduwell" style={{ width: `${c.progress}%` }} />
                </div>
              </div>
            )}
            <div className="mt-4 flex items-center justify-between">
              <Link
                to={`/therapist/courses/${c.id}`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:gap-2 hover:text-brand-700"
              >
                Quản lý <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  if (confirm(`Xóa "${c.title}"?`)) removeMyCourse(c.id)
                }}
                className="inline-flex items-center gap-1 text-xs text-[var(--color-muted)] transition-colors hover:text-red-600"
                aria-label={`Xóa ${c.title}`}
              >
                <Trash2 className="h-3 w-3" /> Xóa
              </button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function BuilderTab({ library, handouts }) {
  const [step, setStep] = useState(1)
  const [draft, setDraft] = useState({
    title: '',
    targetSpecialty: [],
    minSeverity: 'mild',
    maxSeverity: 'moderate',
    sessionCount: 8,
    populationSuitability: ['adults'],
    format: 'video',
    sessions: [],
  })

  const updateDraft = (patch) => setDraft((d) => ({ ...d, ...patch }))

  return (
    <>
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex flex-1 items-center gap-2">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold ${
                    step >= n
                      ? 'border-brand-500 bg-brand-500 text-white'
                      : 'border-[var(--color-border)] text-[var(--color-muted)]'
                  }`}
                >
                  {step > n ? <CheckCircle2 className="h-4 w-4" /> : n}
                </div>
                <span className={`text-sm ${step === n ? 'font-bold text-brand-700' : ''}`}>
                  {n === 1 && 'Thông tin chung'}
                  {n === 2 && 'Sessions'}
                  {n === 3 && 'Review & Publish'}
                </span>
                {n < 3 && <div className="ml-2 h-0.5 flex-1 bg-[var(--color-border)]" />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {step === 1 && (
        <Card>
          <CardContent className="space-y-4 p-6">
            <SectionHeading eyebrow="Bước 1/3" title="Thông tin chung" />
            <div className="space-y-2">
              <label className="text-sm font-medium">Tên curriculum</label>
              <Input
                value={draft.title}
                onChange={(e) => updateDraft({ title: e.target.value })}
                placeholder="VD: Brief CBT cho PTSD"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-2">
                <label className="text-sm font-medium">Số buổi</label>
                <Input
                  type="number"
                  value={draft.sessionCount}
                  onChange={(e) => updateDraft({ sessionCount: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Min severity</label>
                <select
                  value={draft.minSeverity}
                  onChange={(e) => updateDraft({ minSeverity: e.target.value })}
                  className="cbt-input-pill w-full"
                >
                  <option value="none">None</option>
                  <option value="mild">Mild</option>
                  <option value="moderate">Moderate</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Max severity</label>
                <select
                  value={draft.maxSeverity}
                  onChange={(e) => updateDraft({ maxSeverity: e.target.value })}
                  className="cbt-input-pill w-full"
                >
                  <option value="mild">Mild</option>
                  <option value="moderate">Moderate</option>
                  <option value="moderately-severe">Mod-Severe</option>
                  <option value="severe">Severe</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end">
              <Button variant="brand" onClick={() => setStep(2)} disabled={!draft.title}>
                Tiếp tục <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardContent className="space-y-4 p-6">
            <SectionHeading
              eyebrow="Bước 2/3"
              title={`Sessions (${draft.sessionCount} buổi)`}
              description="Sử dụng các handout từ thư viện làm homework."
            />
            <div className="space-y-3">
              {Array.from({ length: draft.sessionCount }).map((_, i) => (
                <Card key={i} variant="default" className="border-l-4 border-brand-300">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                        {i + 1}
                      </span>
                      <Input
                        placeholder={`Tiêu đề Buổi ${i + 1}...`}
                        className="flex-1"
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                ← Quay lại
              </Button>
              <Button variant="brand" onClick={() => setStep(3)}>
                Tiếp tục <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardContent className="space-y-4 p-6">
            <SectionHeading
              eyebrow="Bước 3/3"
              title="Review & Publish"
              icon={Sparkles}
            />
            <div className="rounded-lg bg-blue-50 p-4 text-sm">
              <strong>Preview:</strong> {draft.title} • {draft.sessionCount} buổi • {draft.minSeverity}-
              {draft.maxSeverity}
            </div>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(2)}>
                ← Quay lại
              </Button>
              <Button variant="brand" size="lg">
                <CheckCircle2 className="h-4 w-4" /> Publish curriculum
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  )
}