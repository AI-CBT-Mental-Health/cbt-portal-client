import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  FileQuestion,
  Layers,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  Users,
} from 'lucide-react'

import { Badge, Button, Card, CardContent, DecorativeBlob, Input, SectionHeading, Textarea, UploadList } from '@/components/ui'
import { SessionEditor } from '@/components/curriculum/session-editor'
import { SessionTemplateModal } from '@/components/curriculum/session-template-modal'
import { cloneUploads } from '@/core/storage/cloneUploads'
import { QuizAssignmentDialog } from '@/features/quiz/ui/QuizAssignmentDialog'
import { useQuizAssignment } from '@/features/quiz/data/useQuizAssignment'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import { useCurriculumTemplates } from '@/features/curricula/data/useCurriculumTemplates'
import {
  useCloneCurriculum,
  useCreateCurriculum,
  useDeleteCurriculum,
  useMyCurricula,
} from '@/features/curricula/data/useMyCurricula'
import { useToastStore } from '@/app/providers/toastStore'

/**
 * @file TherapistCoursesPage — 3 tabs: Library | My Courses | Builder.
 * Library: 3 sample curricula (Depression, Anxiety, Panic/PTSD) từ PDF.
 * My Courses: counselor's own published curricula (cloned từ Library).
 * Builder: tạo/sửa curriculum mới.
 */
export function TherapistCoursesPage() {
  const [tab, setTab] = useState('library')
  const { data: curriculaData } = useCurricula()
  const { data: templatesData } = useCurriculumTemplates()
  const { data: mineData } = useMyCurricula()
  const myCourses = mineData?.curricula || []

  const library = curriculaData?.curricula || []
  const templates = templatesData?.templates || []

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Đào tạo</h6>
        <h4>Khóa học <em>của tôi</em></h4>
        <p>
          Thư viện mẫu do quản trị viên duyệt — bạn clone về dùng và sửa thoải mái.
          Hoặc tự tạo khóa học mới với số buổi tùy ý.
        </p>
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
      {tab === 'builder' && (
        <BuilderTab library={library} templates={templates} />
      )}
    </div>
  )
}

function LibraryTab({ library }) {
  const push = useToastStore((s) => s.push)
  const [cloningId, setCloningId] = useState(null)
  const navigate = useNavigate()
  const { mutate: clone, isPending } = useCloneCurriculum()

  /**
   * Clone curriculum mẫu kèm tài liệu, rồi chuyển sang bản của mình.
   *
   * Metadata + sessions do BE nhân bản; tài liệu đính kèm vẫn nằm trong
   * IndexedDB nên vẫn phải copy thủ công (Blob không nằm trong DB của BE).
   * `scopeId` đích là id do **BE sinh** — không dùng id local như trước.
   */
  const handleClone = async (source) => {
    setCloningId(source.id)
    try {
      const course = await new Promise((resolve, reject) => {
        clone(source, { onSuccess: resolve, onError: reject })
      })
      // Tài liệu mẫu (`template/<sourceId>`) → tài liệu của khoá clone (`course/<id>`).
      const { cloned, failed } = await cloneUploads('template', source.id, 'course', course.id)
      push(
        failed > 0 ? 'warning' : 'success',
        failed > 0
          ? `Đã clone "${source.shortTitle || source.title}". ${cloned} tài liệu sao chép, ${failed} tệp lỗi.`
          : `Đã clone "${source.shortTitle || source.title}"${cloned ? ` kèm ${cloned} tài liệu` : ''}.`,
      )
      navigate(`/therapist/courses/${course.id}`)
    } catch (err) {
      push('danger', err?.message || 'Không clone được khóa học.')
    } finally {
      setCloningId(null)
    }
  }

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
            {/* Tài liệu mẫu do admin tải lên — tham vấn viên chỉ XEM và tải
                xuống. Muốn dùng lại thì clone cả curriculum kèm tài liệu sang
                khoá của mình (nút bên dưới). */}
            <div className="border-t pt-3">
              <UploadList
                scope="template"
                scopeId={c.id}
                label="Tài liệu mẫu (quản trị viên duyệt)"
                hint="Ảnh, video, PDF/Word/Excel. Bản gốc không sửa được — hãy clone về khoá của bạn."
                compact
              />
            </div>
            <div className="flex items-center justify-between gap-2 border-t pt-3">
              <Link
                to={`/therapist/courses/${c.id}`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:gap-2 hover:text-brand-700"
              >
                Xem chi tiết <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Button
                variant="brand"
                size="sm"
                onClick={() => handleClone(c)}
                disabled={cloningId === c.id}
              >
                {cloningId === c.id ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Đang sao chép…
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 h-3.5 w-3.5" /> Clone về của tôi
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function MyCoursesTab({ myCourses }) {
  const push = useToastStore((s) => s.push)
  const { mutate: removeCourse, isPending: isRemoving } = useDeleteCurriculum()

  /**
   * Xoá khóa học — BE xoá mềm nên enrollment cũ vẫn còn, chỉ ẩn khỏi danh sách.
   * Nút bị khoá trong lúc gọi để tránh bấm hai lần tạo hai request.
   */
  const handleRemove = (course) => {
    if (!confirm(`Xóa "${course.title}"?`)) return
    removeCourse(course.id, {
      onSuccess: () => push('info', `Đã xoá "${course.title}".`),
      onError: (err) => push('danger', err?.message || 'Không xoá được khóa học.'),
    })
  }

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
                  handleRemove(c)
                }}
                disabled={isRemoving}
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

function BuilderTab({ library, templates = [] }) {
  const [step, setStep] = useState(1)
  const [draft, setDraft] = useState({
    title: '',
    summary: '',
    targetSpecialty: [],
    minSeverity: 'mild',
    maxSeverity: 'moderate',
    sessionCount: 8,
    sessionDurationMin: 50,
    populationSuitability: ['adults'],
    format: 'video',
    sessions: [],
  })
  const [templateModalOpen, setTemplateModalOpen] = useState(false)
  const [templateSessionNumber, setTemplateSessionNumber] = useState(null)
  const [expandedSession, setExpandedSession] = useState(null)
  const [quizDialogOpen, setQuizDialogOpen] = useState(false)

  const { mutate: createCourse, isPending: isPublishing } = useCreateCurriculum()
  const push = useToastStore((s) => s.push)
  const { handleQuizSubmit } = useQuizAssignment()

  const updateDraft = (patch) => setDraft((d) => ({ ...d, ...patch }))

  /**
   * Sinh 1 session trống.
   * @param {number} number
   * @param {number} durationMin
   * @returns {object}
   */
  const blankSession = (number, durationMin) => ({
    number,
    title: '',
    description: '',
    durationMin,
    objectives: [],
    agenda: [],
  })

  /**
   * BUG P0 ĐÃ SỬA — mất dữ liệu khi sửa buổi học.
   *
   * Code cũ:
   *   const updateSession = (number, patch) => {
   *     ensureSessions()                                                   // setState
   *     updateDraft({ sessions: draft.sessions.map(...) })                // stale closure!
   *   }
   * Lần đầu user gõ vào buổi 1: `draft.sessions` = [] (rỗng) nhưng
   * `sessionCount` = 8. `ensureSessions()` setState sinh 8 session, rồi
   * `draft.sessions.map(...)` vẫn đọc MẢNG RỖNG của closure cũ → ghi đè
   * toàn bộ → mọi chỉnh sửa (objectives / agenda) biến mất.
   *
   * Nay dùng DUY NHẤT functional update: đọc `d.sessions` (luôn mới nhất),
   * materialize đủ `d.sessionCount` phần tử, rồi áp patch — trong 1 lần set.
   *
   * @param {number} number
   * @param {object} patch
   */
  const updateSession = (number, patch) => {
    setDraft((d) => ({
      ...d,
      sessions: Array.from({ length: d.sessionCount }, (_, i) => {
        const s = d.sessions[i] || blankSession(i + 1, d.sessionDurationMin)
        return s.number === number ? { ...s, ...patch } : s
      }),
    }))
  }

  /** Đổi số buổi: giữ nguyên nội dung các buổi đã có, thêm/xoá phần dư. */
  const setSessionCount = (sessionCount) => {
    setDraft((d) => ({
      ...d,
      sessionCount,
      sessions: Array.from({ length: sessionCount }, (_, i) => {
        const s = d.sessions[i]
        if (s) return { ...s, number: i + 1 }
        return blankSession(i + 1, d.sessionDurationMin)
      }),
    }))
  }

  /** Buổi đang có tiêu đề hay chưa — dùng cho validate, KHÔNG đụng state. */
  const untitledSessions = useMemo(
    () =>
      Array.from({ length: draft.sessionCount }, (_, i) => draft.sessions[i]).filter(
        (s) => !s?.title,
      ).length,
    [draft.sessionCount, draft.sessions],
  )

  const applyTemplateToAll = (templateId) => {
    const tpl = templates.find((t) => t.id === templateId)
    if (!tpl) return
    const sessionCount = tpl.sessionCount
    const sessions = Array.from({ length: sessionCount }, (_, i) => {
      const tplSession = tpl.sessions[i]
      if (tplSession) {
        return {
          number: i + 1,
          title: tplSession.title,
          description: tplSession.description || '',
          durationMin: tplSession.durationMin,
          objectives: [...(tplSession.objectives || [])],
          agenda: tplSession.agenda ? tplSession.agenda.map((a) => ({ ...a })) : [],
        }
      }
      return {
        number: i + 1,
        title: '',
        description: '',
        durationMin: tpl.sessionDurationMin,
        objectives: [],
        agenda: [],
      }
    })
    updateDraft({
      title: tpl.name,
      summary: tpl.description,
      minSeverity: tpl.minSeverity,
      maxSeverity: tpl.maxSeverity,
      targetSpecialty: [...(tpl.targetSpecialty || [])],
      sessionCount: tpl.sessionCount,
      sessionDurationMin: tpl.sessionDurationMin,
      sessions,
    })
  }

  /**
   * Publish curriculum xuống DB qua `POST /curricula`.
   *
   * BE bắt buộc `title` khác rỗng ở cả curriculum lẫn từng session, nên draft
   * đang soạn dở (buổi chưa đặt tên) vẫn publish được — `toCurriculumApiBody`
   * điền tên mặc định. Việc này quan trọng: nếu siết ở BE thì người dùng mất
   * toàn bộ nội dung đã gõ chỉ vì 1 buổi còn trống.
   */
  const handlePublish = () => {
    if (!draft.title.trim()) {
      push('warning', 'Chưa có tiêu đề — không thể publish.')
      return
    }
    createCourse(
      {
        ...draft,
        shortTitle: draft.shortTitle || draft.title,
        sessionCount: draft.sessionCount,
        sessions: Array.from({ length: draft.sessionCount }, (_, i) => {
          const s = draft.sessions[i]
          return s || blankSession(i + 1, draft.sessionDurationMin)
        }),
      },
      {
        onSuccess: (saved) => {
          push('success', `Đã publish "${saved.title}" vào Khóa học của tôi.`)
          setStep(3)
        },
        onError: (err) => push('danger', err?.message || 'Không publish được khóa học.'),
      },
    )
  }

  return (
    <>
      {/* Quick-fill from template banner — hiện ở cả bước 1 và 2 (bug P0:
          trước đây chỉ render ở step 2 nên bấm ở bước 1 không có phản hồi). */}
      {templates.length > 0 && step >= 1 && step <= 2 && (
        <Card className="border-l-4 border-l-brand-500 bg-gradient-to-r from-brand-50 to-white">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-eduwell text-white shadow-glow-brand">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-bold">Áp dụng mẫu Brief CBT chuẩn</h4>
                <p className="text-xs text-[var(--color-muted)]">
                  Pre-fill 4-8 buổi theo format chuẩn từ Provider Guide (p.143-159).
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {templates.map((tpl) => (
                <Button
                  key={tpl.id}
                  variant="outline"
                  size="sm"
                  onClick={() => applyTemplateToAll(tpl.id)}
                >
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                  {tpl.shortTitle || tpl.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stepper */}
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
              <label htmlFor="builder-title" className="text-sm font-medium">Tên curriculum</label>
              <Input
                id="builder-title"
                value={draft.title}
                onChange={(e) => updateDraft({ title: e.target.value })}
                placeholder="VD: Brief CBT cho PTSD"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="builder-summary" className="text-sm font-medium">Mô tả ngắn</label>
              <Textarea
                id="builder-summary"
                value={draft.summary}
                onChange={(e) => updateDraft({ summary: e.target.value })}
                placeholder="Tóm tắt mục tiêu và đối tượng phù hợp..."
                rows={2}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-2">
                <label htmlFor="builder-session-count" className="text-sm font-medium">Số buổi</label>
                <Input
                  id="builder-session-count"
                  type="number"
                  value={draft.sessionCount}
                  min={1}
                  max={20}
                  onChange={(e) => setSessionCount(Number(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="builder-session-duration" className="text-sm font-medium">Phút/buổi</label>
                <Input
                  id="builder-session-duration"
                  type="number"
                  value={draft.sessionDurationMin}
                  onChange={(e) => updateDraft({ sessionDurationMin: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="builder-min-severity" className="text-sm font-medium">Min severity</label>
                <select
                  id="builder-min-severity"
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
                <label htmlFor="builder-max-severity" className="text-sm font-medium">Max severity</label>
                <select
                  id="builder-max-severity"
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
              description="Mỗi buổi có tiêu đề + mô tả, mục tiêu và agenda. Bài tập không soạn sẵn trong giáo trình — bác sĩ giao riêng cho từng bệnh nhân ở từng buổi."
            />

            <div className="space-y-2">
              {Array.from({ length: draft.sessionCount }).map((_, i) => {
                const number = i + 1
                const session = draft.sessions[i] || blankSession(number, draft.sessionDurationMin)
                return (
                  <SessionEditor
                    key={number}
                    session={session}
                    onChange={(patch) => updateSession(number, patch)}
                    attachmentScopeId={draft.id || 'draft'}
                    isExpanded={expandedSession === number}
                    onToggle={() => setExpandedSession(expandedSession === number ? null : number)}
                    onOpenTemplate={() => {
                      setTemplateSessionNumber(number)
                      setTemplateModalOpen(true)
                    }}
                  />
                )
              })}
            </div>

            {untitledSessions > 0 && (
              <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-700">
                Còn {untitledSessions} buổi chưa đặt tên — hãy điền tiêu đề trước khi tiếp tục.
              </p>
            )}

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                ← Quay lại
              </Button>
              <Button
                variant="brand"
                onClick={() => setStep(3)}
                disabled={untitledSessions > 0}
              >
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
              {draft.maxSeverity} • {draft.sessionDurationMin} phút/buổi
              <div className="mt-2 grid gap-1 text-xs">
                {Array.from({ length: draft.sessionCount }, (_, i) => {
                  const s = draft.sessions[i]
                  return (
                    <div key={i}>
                      Buổi {i + 1}: {s?.title || '(chưa đặt tên)'} · {s?.objectives?.length || 0} mục
                      tiêu · {s?.agenda?.length || 0} agenda
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <Button variant="outline" onClick={() => setStep(2)}>
                ← Quay lại
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setQuizDialogOpen(true)}>
                  <FileQuestion className="mr-1.5 h-4 w-4" />
                  Tạo bài tập
                </Button>
                {/* BUG P0: nút này trước đây không có onClick nên bấm không ăn. */}
                <Button
                  variant="brand"
                  size="lg"
                  onClick={handlePublish}
                  disabled={isPublishing}
                >
                  {isPublishing ? (
                    <>
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Đang lưu…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" /> Publish curriculum
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Template modal */}
      <SessionTemplateModal
        open={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        currentSession={{
          number: templateSessionNumber,
          durationMin: draft.sessionDurationMin,
        }}
        onApply={(payload) => {
          if (templateSessionNumber) {
            updateSession(templateSessionNumber, payload)
          }
        }}
      />

      {/* Quiz dialog */}
      <QuizAssignmentDialog
        open={quizDialogOpen}
        onClose={() => setQuizDialogOpen(false)}
        courseContext={{
          title: draft.title,
          courseId: draft.id || 'draft',
          sessions: draft.sessions,
        }}
        onSubmit={handleQuizSubmit}
      />
    </>
  )
}