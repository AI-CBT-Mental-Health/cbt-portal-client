/**
 * @file CourseEditorModal — sửa giáo trình thuộc "Khóa học của tôi".
 *
 * BUG P0 đã sửa: nút "Chỉnh sửa" trên `/therapist/courses/:id` không có `onClick`
 * nên bấm không có phản hồi. Modal này là nơi xử lý thật: chỉnh metadata
 * (tên, mô tả, mức độ, số buổi, thời lượng, chuyên khoá, quần thể, format) và
 * chỉnh từng buổi (tiêu đề, mô tả, mục tiêu, agenda, tài liệu đính kèm).
 *
 * KHÔNG có ô "homework" ở đây — xem `src/features/treatment/domain/homeworkPolicy.js`
 * để hiểu lý do lâm sàng. Bài tập chỉ giao cá nhân theo từng bệnh nhân ở
 * từng buổi qua `/therapist/assignments` hoặc từ lịch buổi hẹn.
 *
 * Pure controlled modal — mọi sửa đổi nằm trong state cục bộ, chỉ ghi xuống
 * API (`PATCH /curricula/:id`) khi bấm "Lưu thay đổi". Modal chỉ đóng sau khi
 * lưu thành công — nếu đóng ngay, lỗi 422/403 sẽ bay mất cùng nội dung đã
 * nhập.
 */

import { useId, useState } from 'react'
import {
  AlertCircle,
  Clock,
  GripVertical,
  ListChecks,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react'

import { Button, Card, CardContent, FileUpload, Input, Textarea } from '@/components/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

/** Các mức PHQ-9 theo thang điểm, dùng cho min/max severity. */
const SEVERITY_OPTIONS = [
  { value: 'none', label: 'Không' },
  { value: 'mild', label: 'Nhẹ' },
  { value: 'moderate', label: 'Trung bình' },
  { value: 'moderately-severe', label: 'TB — Nặng' },
  { value: 'severe', label: 'Nặng' },
]

const FORMAT_OPTIONS = [
  { value: 'video', label: 'Video' },
  { value: 'in-person', label: 'In-person' },
]

const POPULATION_OPTIONS = [
  { value: 'adults', label: 'Người lớn' },
  { value: 'older_adults', label: 'Người cao tuổi' },
  { value: 'adolescents', label: 'Vị thành niên' },
  { value: 'telehealth_ok', label: 'Telehealth phù hợp' },
  { value: 'comorbidity_ok', label: 'Có đồng bệnh' },
]

/** Một buổi học trống. KHÔNG có `homework` — xem header file. */
function blankSession(number, durationMin) {
  return { number, title: '', description: '', durationMin, objectives: [], agenda: [] }
}

/**
 * Chuẩn hoá session cũ (có thể còn `homework` từ dữ liệu cũ trong localStorage)
 * về shape mới: bỏ `homework`, luôn có `objectives`/`agenda` là mảng.
 * @param {object} s
 * @param {number} index
 * @param {number} defaultDuration
 * @returns {object}
 */
function normalizeSession(s, index, defaultDuration) {
  const base = s || blankSession(index + 1, defaultDuration)
  const { homework: _staleHomework, ...rest } = base
  return {
    ...blankSession(index + 1, defaultDuration),
    ...rest,
    number: index + 1,
    durationMin: base.durationMin || defaultDuration,
    objectives: Array.isArray(base.objectives) ? base.objectives : [],
    agenda: Array.isArray(base.agenda) ? base.agenda : [],
  }
}

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {object} props.course - curriculum gốc (để khởi tạo draft)
 * @param {function} props.onSave - (patch) => Promise|void — patch chỉ gồm field đã sửa
 */
export function CourseEditorModal({ open, onClose, course, onSave }) {
  const baseId = useId()
  const [draft, setDraft] = useState(null)
  const [expanded, setExpanded] = useState(null)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  /**
   * Mỗi lần mở modal về lại bản gốc (không giữ sửa đổi dang dở của lần trước).
   *
   * Cố tình KHÔNG dùng `useEffect`: setState trong effect tạo thêm 1 vòng render
   * và lộ trạng thái trung gian. React khuyến nghị "adjust state during render" —
   * so sánh với giá trị đã lưu, nếu lệch thì set ngay trong render. Cùng pattern
   * với `SessionDetailModal`.
   */
  const courseKey = open && course ? `${course.id}|${course.updatedAt || ''}` : null
  const [lastCourseKey, setLastCourseKey] = useState(
    /** @type {string|null} */ (null),
  )
  if (lastCourseKey !== courseKey) {
    setLastCourseKey(courseKey)
    if (!courseKey) {
      setDraft(null)
    } else {
      const duration = course.sessionDurationMin || 50
      const count = course.sessionCount || course.sessions?.length || 1
      setDraft({
        title: course.title || '',
        shortTitle: course.shortTitle || '',
        summary: course.summary || '',
        minSeverity: course.minSeverity || 'mild',
        maxSeverity: course.maxSeverity || 'moderate',
        sessionCount: count,
        sessionDurationMin: duration,
        format: course.format || 'video',
        targetSpecialty: course.targetSpecialty || [],
        populationSuitability: course.populationSuitability || ['adults'],
        techniques: course.techniques || [],
        sessions: Array.from({ length: count }, (_, i) =>
          normalizeSession(course.sessions?.[i], i, duration),
        ),
      })
      setExpanded(null)
      setError('')
    }
  }

  if (!open || !course) return null
  if (!draft) return null

  const update = (patch) => setDraft((d) => ({ ...d, ...patch }))

  const updateSession = (index, patch) =>
    setDraft((d) => ({
      ...d,
      sessions: d.sessions.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }))

  /** Đổi số buổi: giữ nội dung buổi đã có, thêm/xoá phần dư. */
  const setSessionCount = (raw) => {
    const n = Math.max(1, Math.min(20, Number(raw) || 1))
    setDraft((d) => ({
      ...d,
      sessionCount: n,
      sessions: Array.from({ length: n }, (_, i) =>
        normalizeSession(d.sessions[i], i, d.sessionDurationMin),
      ),
    }))
  }

  const toggleListValue = (field, value) =>
    setDraft((d) => ({
      ...d,
      [field]: d[field].includes(value)
        ? d[field].filter((v) => v !== value)
        : [...d[field], value],
    }))

  const handleSave = async () => {
    if (isSaving) return
    if (!draft.title.trim()) {
      setError('Tên giáo trình không được để trống.')
      return
    }
    const untitled = draft.sessions.filter((s) => !s.title.trim()).length
    if (untitled > 0) {
      setError(`Còn ${untitled} buổi chưa đặt tên — hãy điền tiêu đề hoặc xoá bớt buổi.`)
      return
    }
    if (draft.minSeverity && draft.maxSeverity) {
      const rank = { none: 0, mild: 1, moderate: 2, 'moderately-severe': 3, severe: 4 }
      if (rank[draft.minSeverity] > rank[draft.maxSeverity]) {
        setError('Mức độ tối thiểu không được cao hơn mức độ tối đa.')
        return
      }
    }

    setIsSaving(true)
    setError('')
    try {
      await onSave({
        title: draft.title.trim(),
        shortTitle: draft.shortTitle.trim() || draft.title.trim(),
        summary: draft.summary,
        minSeverity: draft.minSeverity,
        maxSeverity: draft.maxSeverity,
        sessionCount: draft.sessions.length,
        sessionDurationMin: draft.sessionDurationMin,
        format: draft.format,
        targetSpecialty: draft.targetSpecialty,
        populationSuitability: draft.populationSuitability,
        techniques: draft.techniques,
        sessions: draft.sessions,
      })
      onClose()
    } catch (err) {
      // Giữ modal mở để không mất phần đã nhập — lỗi hiển thị ngay dưới form.
      setError(err?.message || 'Không lưu được giáo trình.')
    } finally {
      setIsSaving(false)
    }
  }

  const titleId = `${baseId}-title`

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
      {/* Lớp phủ nền bắt click để đóng — dùng <button> native để có sẵn
          keyboard/role accessibility (nút đóng + Escape xử lý trong `Card`). */}
      <button
        type="button"
        aria-label="Đóng"
        onClick={onClose}
        className="absolute inset-0 -z-10 cursor-default"
      />
      <Card
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="my-8 w-full max-w-4xl"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose()
        }}
      >
        <div className="flex items-start justify-between border-b bg-white p-4">
          <div>
            <h3 id={titleId} className="text-lg font-bold">
              Chỉnh sửa giáo trình
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-muted)]">
              Sửa thông tin chung và nội dung từng buổi. Bài tập không nằm trong
              giáo trình — giao riêng cho từng bệnh nhân ở từng buổi.
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <CardContent className="max-h-[65vh] space-y-6 overflow-y-auto p-5">
          {/* Thông tin chung */}
          <section className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wide text-[var(--color-muted)]">
              Thông tin chung
            </h4>
            <div className="space-y-1.5">
              <label htmlFor={`${baseId}-name`} className="text-sm font-medium">
                Tên giáo trình
              </label>
              <Input
                id={`${baseId}-name`}
                value={draft.title}
                onChange={(e) => update({ title: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`${baseId}-short`} className="text-sm font-medium">
                Tên ngắn (hiển thị trên thẻ)
              </label>
              <Input
                id={`${baseId}-short`}
                value={draft.shortTitle}
                onChange={(e) => update({ shortTitle: e.target.value })}
                placeholder="VD: CBT Trầm cảm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`${baseId}-summary`} className="text-sm font-medium">
                Mô tả
              </label>
              <Textarea
                id={`${baseId}-summary`}
                value={draft.summary}
                onChange={(e) => update({ summary: e.target.value })}
                rows={3}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor={`${baseId}-count`} className="text-sm font-medium">
                  Số buổi
                </label>
                <Input
                  id={`${baseId}-count`}
                  type="number"
                  min={1}
                  max={20}
                  value={draft.sessionCount}
                  onChange={(e) => setSessionCount(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor={`${baseId}-duration`} className="text-sm font-medium">
                  Phút / buổi
                </label>
                <Input
                  id={`${baseId}-duration`}
                  type="number"
                  min={15}
                  max={180}
                  step={5}
                  value={draft.sessionDurationMin}
                  onChange={(e) =>
                    update({ sessionDurationMin: Number(e.target.value) || 50 })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor={`${baseId}-format`} className="text-sm font-medium">
                  Hình thức
                </label>
                <Select
                  id={`${baseId}-format`}
                  value={draft.format}
                  onValueChange={(v) => update({ format: v })}
                >
                  <SelectTrigger
                    id={`${baseId}-format`}
                    className="cbt-input-pill h-10 w-full text-sm"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FORMAT_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor={`${baseId}-min-sev`} className="text-sm font-medium">
                  Mức độ tối thiểu
                </label>
                <Select
                  id={`${baseId}-min-sev`}
                  value={draft.minSeverity}
                  onValueChange={(v) => update({ minSeverity: v })}
                >
                  <SelectTrigger
                    id={`${baseId}-min-sev`}
                    className="cbt-input-pill h-10 w-full text-sm"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SEVERITY_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor={`${baseId}-max-sev`} className="text-sm font-medium">
                  Mức độ tối đa
                </label>
                <Select
                  id={`${baseId}-max-sev`}
                  value={draft.maxSeverity}
                  onValueChange={(v) => update({ maxSeverity: v })}
                >
                  <SelectTrigger
                    id={`${baseId}-max-sev`}
                    className="cbt-input-pill h-10 w-full text-sm"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SEVERITY_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">Chuyên khoá mục tiêu</legend>
              <div className="flex flex-wrap gap-1.5">
                {['Trầm cảm', 'Lo âu', 'PTSD', 'Rối loạn lương tâm', 'Nghiện chất kích thích'].map(
                  (s) => {
                    const on = draft.targetSpecialty.includes(s)
                    return (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleListValue('targetSpecialty', s)}
                        className={cn(
                          'rounded-full border px-3 py-1 text-xs font-medium transition',
                          on
                            ? 'border-brand-500 bg-eduwell text-white'
                            : 'border-[var(--color-border)] bg-white text-[var(--color-muted)] hover:border-brand-300 hover:text-brand-700',
                        )}
                      >
                        {s}
                      </button>
                    )
                  },
                )}
              </div>
            </fieldset>
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">Quần thể phù hợp</legend>
              <div className="flex flex-wrap gap-1.5">
                {POPULATION_OPTIONS.map((o) => {
                  const on = draft.populationSuitability.includes(o.value)
                  return (
                    <button
                      key={o.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleListValue('populationSuitability', o.value)}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-medium transition',
                        on
                          ? 'border-brand-500 bg-eduwell text-white'
                          : 'border-[var(--color-border)] bg-white text-[var(--color-muted)] hover:border-brand-300 hover:text-brand-700',
                      )}
                    >
                      {o.label}
                    </button>
                  )
                })}
              </div>
            </fieldset>
            <div className="space-y-1.5">
              <label htmlFor={`${baseId}-techniques`} className="text-sm font-medium">
                Kỹ thuật CBT (ngăn cách bằng dấu phẩy)
              </label>
              <Input
                id={`${baseId}-techniques`}
                value={draft.techniques.join(', ')}
                onChange={(e) =>
                  update({
                    techniques: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
          </section>

          {/* Sessions */}
          <section className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wide text-[var(--color-muted)]">
              Buổi học ({draft.sessions.length})
            </h4>
            <p className="rounded bg-blue-50 px-3 py-2 text-xs text-blue-800">
              Giáo trình chỉ mô tả <strong>mục tiêu</strong> và <strong>chương trình buổi học</strong>.
              Bài tập không soạn sẵn ở đây — bác sĩ giao riêng cho từng bệnh nhân sau khi
              đánh giá tình trạng họ ở buổi đó.
            </p>
            <div className="space-y-2">
              {draft.sessions.map((s, i) => (
                <SessionEditCard
                  key={i}
                  session={s}
                  scopeId={course.id}
                  isOpen={expanded === i}
                  onToggle={() => setExpanded(expanded === i ? null : i)}
                  onChange={(patch) => updateSession(i, patch)}
                  onRemove={() =>
                    setSessionCount(Math.max(1, draft.sessions.length - 1))
                  }
                  canRemove={draft.sessions.length > 1}
                />
              ))}
            </div>
          </section>
        </CardContent>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-brand-50/30 p-4">
          <div className="min-w-0 flex-1 text-xs">
            {error ? (
              <span className="flex items-center gap-1.5 rounded bg-red-50 px-2 py-1.5 text-red-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {error}
              </span>
            ) : (
              <span className="text-[var(--color-muted)]">
                Thay đổi chỉ lưu vào khóa học của bạn, không ảnh hưởng bản gốc trong thư viện.
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} disabled={isSaving}>
              Hủy
            </Button>
            <Button variant="brand" onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Đang lưu…' : 'Lưu thay đổi'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

/** Một buổi học có sẵn để sửa nhanh trong modal. */
function SessionEditCard({
  session,
  scopeId,
  isOpen,
  onToggle,
  onChange,
  onRemove,
  canRemove,
}) {
  const baseId = useId()
  const objectives = session.objectives || []
  const agenda = session.agenda || []
  const totalMinutes = agenda.reduce((sum, a) => sum + (Number(a.minutes) || 0), 0)
  const minutesWarning =
    session.durationMin && totalMinutes > 0 && Math.abs(totalMinutes - session.durationMin) > 5

  return (
    <div className="rounded-lg border border-[var(--color-border)]">
      <div className="flex items-center gap-2 p-2.5">
        <GripVertical className="h-4 w-4 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-eduwell text-sm font-bold text-white">
          {session.number}
        </div>
        <Input
          value={session.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder={`Tiêu đề Buổi ${session.number}...`}
          className="h-9 flex-1 font-semibold"
          aria-label={`Tiêu đề Buổi ${session.number}`}
        />
        <div className="flex shrink-0 items-center gap-1 text-xs text-[var(--color-muted)]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <Input
            type="number"
            min={15}
            max={180}
            step={5}
            value={session.durationMin}
            onChange={(e) => onChange({ durationMin: Number(e.target.value) || 50 })}
            className="h-8 w-16 text-center text-xs"
            aria-label={`Thời lượng Buổi ${session.number}`}
          />
        </div>
        {canRemove && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            aria-label={`Xoá Buổi ${session.number}`}
            className="h-8 w-8 shrink-0 text-red-500 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="h-8 shrink-0 text-xs"
        >
          {isOpen ? 'Thu gọn' : 'Mở rộng'}
        </Button>
      </div>

      {isOpen && (
        <div className="space-y-4 border-t bg-brand-50/20 p-3">
          <div className="space-y-1.5">
            <label htmlFor={`${baseId}-desc`} className="text-xs font-semibold text-[var(--color-muted)]">
              Mô tả buổi học
            </label>
            <Textarea
              id={`${baseId}-desc`}
              value={session.description || ''}
              onChange={(e) => onChange({ description: e.target.value })}
              rows={2}
              className="text-sm"
              placeholder="Tóm tắt nội dung buổi học cho bệnh nhân..."
            />
          </div>

          <fieldset className="space-y-1.5">
            <div className="flex items-center justify-between">
              <legend className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]">
                <Target className="h-3.5 w-3.5" aria-hidden="true" />
                Mục tiêu buổi học
              </legend>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange({ objectives: [...objectives, ''] })}
                className="h-6 text-xs"
              >
                <Plus className="mr-1 h-3 w-3" /> Thêm
              </Button>
            </div>
            {objectives.length === 0 && (
              <p className="text-xs italic text-[var(--color-muted)]">
                Chưa có mục tiêu — bệnh nhân sẽ không biết buổi học nhằm mục đích gì.
              </p>
            )}
            <div className="space-y-1.5">
              {objectives.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-brand-500" aria-hidden="true">
                    •
                  </span>
                  <Input
                    value={o}
                    onChange={(e) => {
                      const next = [...objectives]
                      next[i] = e.target.value
                      onChange({ objectives: next })
                    }}
                    placeholder={`Mục tiêu ${i + 1}...`}
                    className="h-8 text-sm"
                    aria-label={`Mục tiêu ${i + 1} buổi ${session.number}`}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onChange({ objectives: objectives.filter((_, j) => j !== i) })}
                    className="h-7 w-7 text-[var(--color-muted)] hover:text-red-500"
                    aria-label={`Xoá mục tiêu ${i + 1} buổi ${session.number}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-1.5">
            <div className="flex items-center justify-between">
              <legend className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]">
                <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                Agenda (phân bổ thời gian)
              </legend>
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'text-xs font-bold',
                    minutesWarning ? 'text-amber-600' : 'text-emerald-600',
                  )}
                >
                  {totalMinutes}/{session.durationMin} phút
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange({ agenda: [...agenda, { item: '', minutes: 10 }] })}
                  className="h-6 text-xs"
                >
                  <Plus className="mr-1 h-3 w-3" /> Thêm
                </Button>
              </div>
            </div>
            {agenda.length === 0 && (
              <p className="text-xs italic text-[var(--color-muted)]">
                Chưa có agenda — bác sĩ và bệnh nhân không biết phân bổ thời gian.
              </p>
            )}
            <div className="space-y-1.5">
              {agenda.map((a, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-6 shrink-0 text-center text-xs text-[var(--color-muted)]">
                    {i + 1}.
                  </span>
                  <Input
                    value={a.item}
                    onChange={(e) => {
                      const next = [...agenda]
                      next[i] = { ...next[i], item: e.target.value }
                      onChange({ agenda: next })
                    }}
                    placeholder="Hoạt động..."
                    className="h-8 flex-1 text-sm"
                    aria-label={`Hoạt động ${i + 1} buổi ${session.number}`}
                  />
                  <Input
                    type="number"
                    min={1}
                    max={120}
                    value={a.minutes}
                    onChange={(e) => {
                      const next = [...agenda]
                      next[i] = { ...next[i], minutes: Number(e.target.value) }
                      onChange({ agenda: next })
                    }}
                    className="h-8 w-16 text-center text-sm"
                    aria-label={`Số phút hoạt động ${i + 1} buổi ${session.number}`}
                  />
                  <span className="text-xs text-[var(--color-muted)]">phút</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onChange({ agenda: agenda.filter((_, j) => j !== i) })}
                    className="h-7 w-7 text-[var(--color-muted)] hover:text-red-500"
                    aria-label={`Xoá hoạt động ${i + 1} buổi ${session.number}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
            {minutesWarning && (
              <p className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-700">
                Tổng agenda ({totalMinutes} phút) lệch so với thời lượng ({session.durationMin} phút) — nên điều
                chỉnh để khớp.
              </p>
            )}
          </fieldset>

          <FileUpload
            scope="session"
            scopeId={`${scopeId}-${session.number}`}
            label="Tài liệu buổi học"
            hint="Slide, tài liệu in, video minh hoạ. Bệnh nhân có thể xem trước phần này."
          />
        </div>
      )}
    </div>
  )
}
