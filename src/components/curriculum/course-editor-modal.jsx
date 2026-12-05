/**
 * @file CourseEditorModal — soạn / sửa curriculum theo chuẩn CBT.
 *
 * ## Phase E — rút gọn editor
 *
 * Editor cũ dài ~520 dòng vì ông chứa mọi trường của cả 2 hệ kho (template
 * lâm sàng + course marketing). Sau khi gộp 2 hệ về 1 bảng
 * `treatment_curricula`, chỉ còn 5 nhóm thông tin thực sự dùng trong CBT:
 *
 *   1. **Tên chương trình điều trị** — `title`.
 *   2. **Mục tiêu lâm sàng** — `summary` (mô tả ngắn chương trình dành cho
 *      bệnh nhân).
 *   3. **Mức độ PHQ-9** — `minSeverity` / `maxSeverity` (thang điểm, dùng để
 *      lọc bệnh nhân phù hợp).
 *   4. **Chuyên môn mục tiêu** — `targetSpecialty`.
 *   5. **Danh sách buổi** — mỗi buổi có *tiêu đề*, *thời lượng*, *mục tiêu*
 *      và *agenda*.
 *
 * ĐÃ BỎ (không dùng trong lâm sàng CBT):
 *   - `shortTitle` — trùng `title`, chỉ gây nhầm lẫn khi sửa.
 *   - `format` (video / in-person) — không ảnh hưởng quyết định lâm sàng.
 *   - `populationSuitability` — thay bằng mức độ PHQ-9 + chuyên môn.
 *   - `techniques` (CSV) — kỹ thuật CBT nằm trong agenda từng buổi.
 *   - Cảnh báo "lệch phút" — chỉ là phiền, không chặn gì.
 *
 * Bài tập (homework) KHÔNG nằm ở đây — xem
 * `src/features/treatment/domain/homeworkPolicy.js`. Bài tập được giao riêng
 * cho từng bệnh nhân ở từng buổi qua `/therapist/assignments`.
 *
 * Pure controlled modal — mọi sửa đổi nằm trong state cục bộ, chỉ ghi xuống
 * API (`POST /curricula` hoặc `PATCH /curricula/:id`) khi bấm "Lưu thay đổi".
 * Modal chỉ đóng sau khi lưu thành công — nếu đóng ngay, lỗi 422/403 sẽ bay
 * mất cùng nội dung đã nhập.
 */

import {
  AlertCircle,
  BookOpenText,
  Clock,
  GripVertical,
  ListChecks,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react'
import { useId, useState } from 'react'

import { PresetField } from './preset-field'
import { SessionModuleSelect } from './session-module-select'

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@/components/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { updateSessionModules } from '@/features/curricula/domain/sessionModulePlan'
import { specialtyLabel } from '@/features/curricula/domain/specialties'
import { SessionContentEditor } from '@/features/curricula/ui/SessionContentEditor'
import { cn } from '@/lib/utils'

/**
 * Các mức PHQ-9 theo thang điểm, dùng cho min/max severity.
 *
 * Thứ tự phải khớp với `severityRank` ở `matcher.ts`:
 * `minimal < mild < moderate < moderately-severe < severe`.
 */

const SEVERITY_OPTIONS = [
  { value: 'minimal', label: 'Nhẹ tối thiểu' },
  { value: 'mild', label: 'Nhẹ' },
  { value: 'moderate', label: 'Trung bình' },
  { value: 'moderately-severe', label: 'TB — Nặng' },
  { value: 'severe', label: 'Nặng' },
]

/** Chuyên môn mục tiêu — dùng để lọc bệnh nhân theo vấn đề chính. */
const SPECIALTY_OPTIONS = [
  'depression',
  'anxiety',
  'ptsd',
  'Rối loạn lương tâm',
  'Nghiện chất kích thích',
  'Mất ngủ',
  'Căng thẳng công việc',
]

const LEVEL_OPTIONS = ['Cơ bản', 'Trung cấp', 'Nâng cao', 'Mọi cấp độ']
const DURATION_OPTIONS = ['3 tuần', '4 tuần', '6 tuần', '8 tuần', '12 tuần']
const FORMAT_OPTIONS = [
  ['audio', 'Điện thoại'],
  ['chat', 'Nhắn tin'],
  ['hybrid', 'Kết hợp'],
  ['other', 'Khác'],
]
const MULTI_OPTIONS = {
  populationText: [
    'Người trưởng thành',
    'Thanh thiếu niên',
    'Người cao tuổi',
    'Sinh viên',
    'Người đi làm',
  ],
  techniquesText: [
    'Giáo dục tâm lý',
    'Tái cấu trúc nhận thức',
    'Hoạt hóa hành vi',
    'Tiếp xúc',
    'Thư giãn',
    'Giải quyết vấn đề',
    'Chánh niệm',
  ],
}

/** Một phiên điều trị trống. KHÔNG có `homework` — xem header file. */
function blankSession(number, durationMin) {
  return {
    number,
    title: '',
    durationMin,
    moduleIds: [],
    objectives: [],
    agenda: [],
    lessonPlan: '',
    materials: [],
  }
}

/**
 * Chuẩn hoá `moduleIds` về mảng.
 *
 * BE lưu `moduleIds` ở cột JSON — response có thể trả về **chuỗi JSON** (cache
 * Redis cũ hoặc endpoint chưa parse) thay vì mảng. Nếu đẩy chuỗi thẳng vào
 * `<select multiple>` React sẽ cảnh báo và hiển thị sai trạng thái chọn.
 *
 * @param {unknown} raw
 * @returns {string[]}
 */
function toModuleIds(raw) {
  if (Array.isArray(raw)) return raw.filter((id) => typeof id === 'string' && id)
  if (typeof raw !== 'string' || !raw.trim()) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string' && id) : []
  } catch {
    return []
  }
}

/**
 * Chuẩn hoá session cũ (có thể còn `homework` / `description` từ dữ liệu cũ)
 * về shape mới: luôn có `objectives`/`agenda`/`moduleIds` là mảng.
 *
 * @param {object} s
 * @param {number} index
 * @param {number} defaultDuration
 * @returns {object}
 */
function normalizeSession(s, index, defaultDuration) {
  const base = s || blankSession(index + 1, defaultDuration)
  const { homework: _staleHomework, description: _staleDescription, ...rest } = base
  return {
    ...blankSession(index + 1, defaultDuration),
    ...rest,
    number: base.number ?? index + 1,
    durationMin: base.durationMin || defaultDuration,
    moduleIds: toModuleIds(base.moduleIds),
    objectives: Array.isArray(base.objectives) ? base.objectives : [],
    agenda: Array.isArray(base.agenda) ? base.agenda : [],
    lessonPlan: typeof base.lessonPlan === 'string' ? base.lessonPlan : '',
    materials: Array.isArray(base.materials) ? base.materials : [],
  }
}

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {object} props.course - curriculum gốc (để khởi tạo draft)
 * @param {function} props.onSave - (patch) => Promise|void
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
   * so sánh với giá trị đã lưu, nếu lệch thì set ngay trong render.
   */
  const courseKey = open && course ? `${course.id}|${course.updatedAt || ''}` : null
  const [lastCourseKey, setLastCourseKey] = useState(/** @type {string|null} */ (null))
  if (lastCourseKey !== courseKey) {
    setLastCourseKey(courseKey)
    if (!courseKey) {
      setDraft(null)
    } else {
      const duration = course.sessionDurationMin || 50
      const count = course.sessionCount || course.sessions?.length || 1
      setDraft({
        title: course.title || '',
        summary: course.summary || '',
        shortTitle: course.shortTitle || '',
        populationText: (course.populationSuitability || []).join('\n'),
        techniquesText: (course.techniques || []).join('\n'),
        format: FORMAT_OPTIONS.some(([value]) => value === course.format) ? course.format : 'other',
        source: course.source || '',
        subtitle: course.subtitle || '',
        scheduleNote: course.scheduleNote || '',
        recommendations: course.recommendations || '',
        facilitatorName: course.facilitatorName || '',
        facilitatorBio: course.facilitatorBio || '',
        level: course.level || '',
        durationLabel: course.durationLabel || '',
        outcomesText: (course.outcomes || []).join('\n'),
        minSeverity: course.minSeverity || 'mild',
        maxSeverity: course.maxSeverity || 'severe',
        sessionCount: count,
        sessionDurationMin: duration,
        targetSpecialty: course.targetSpecialty || [],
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

  const isNew = course.id === '__new__'
  const isUnchangedLegacySession = (session) => {
    const original = course.sessions?.find((item) => item.number === session.number)
    return (
      !isNew &&
      original &&
      toModuleIds(original.moduleIds).length === 0 &&
      JSON.stringify(
        normalizeSession(original, session.number - 1, course.sessionDurationMin || 50),
      ) === JSON.stringify(session)
    )
  }

  const update = (patch) => setDraft((d) => ({ ...d, ...patch }))

  const updateSession = (index, patch) =>
    setDraft((d) => ({
      ...d,
      sessions: d.sessions.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }))

  /** Đổi số buổi: giữ nội dung buổi đã có, thêm/xoá phần dư. */
  const setSessionCount = (raw) => {
    const n = Math.max(1, Math.min(20, Number(raw) || 1))
    if (
      draft.sessions
        .slice(n)
        .some(
          (session) => session.locked || course.protectedSessionNumbers?.includes(session.number),
        )
    ) {
      setError(
        'Không thể xóa buổi đã diễn ra hoặc đang có lịch hẹn. Lịch sử điều trị được giữ nguyên.',
      )
      return
    }
    setDraft((d) => ({
      ...d,
      sessionCount: n,
      sessions: Array.from(
        { length: n },
        (_, i) =>
          d.sessions[i] ||
          blankSession(
            Math.max(0, ...d.sessions.map((session) => session.number)) + i - d.sessions.length + 1,
            d.sessionDurationMin,
          ),
      ),
    }))
  }

  const toggleSpecialty = (value) =>
    setDraft((d) => ({
      ...d,
      targetSpecialty: d.targetSpecialty.includes(value)
        ? d.targetSpecialty.filter((v) => v !== value)
        : [...d.targetSpecialty, value],
    }))

  const handleSave = async () => {
    if (isSaving) return
    if (!draft.title.trim()) {
      setError('Tên chương trình điều trị không được để trống.')
      return
    }
    const untitled = draft.sessions.filter((s) => !s.title.trim()).length
    if (untitled > 0) {
      setError(`Còn ${untitled} buổi chưa đặt tên — hãy điền tiêu đề hoặc xoá bớt buổi.`)
      return
    }
    // Mỗi buổi phải có ít nhất 1 module thì chương trình mới chạy được.
    // Buổi đã diễn ra / có lịch hẹn được miễn: giữ nguyên lịch sử, kể cả khi
    // bản gốc cũ chưa có module.
    const missingModuleSessions = draft.sessions.filter(
      (s) =>
        !(s.locked || course.protectedSessionNumbers?.includes(s.number)) &&
        !isUnchangedLegacySession(s) &&
        toModuleIds(s.moduleIds).length === 0,
    )
    if (missingModuleSessions.length > 0) {
      const numbers = missingModuleSessions.map((s) => s.number).join(', ')
      setError(`Buổi ${numbers} chưa chọn module — mỗi buổi điều trị cần ít nhất 1 module.`)
      return
    }
    const rank = {
      minimal: 0,
      mild: 1,
      moderate: 2,
      'moderately-severe': 3,
      severe: 4,
    }
    if (rank[draft.minSeverity] > rank[draft.maxSeverity]) {
      setError('Mức độ tối thiểu không được cao hơn mức độ tối đa.')
      return
    }

    const outcomes = draft.outcomesText
      .split('\n')
      .map((text) => text.trim())
      .filter(Boolean)
    if (outcomes.length > 20 || outcomes.some((text) => text.length > 500)) {
      setError('Nhập tối đa 20 kết quả mong đợi, mỗi kết quả không quá 500 ký tự.')
      return
    }
    if (
      [draft.populationText, draft.techniquesText].some((value) =>
        value.split('\n').some((line) => line.trim().length > 200),
      )
    ) {
      setError('Mỗi đối tượng hoặc kỹ thuật không được vượt quá 200 ký tự.')
      return
    }
    setIsSaving(true)
    setError('')
    try {
      await onSave({
        title: draft.title.trim(),
        summary: draft.summary,
        shortTitle: draft.shortTitle.trim() || null,
        populationSuitability: draft.populationText
          .split('\n')
          .map((text) => text.trim())
          .filter(Boolean),
        techniques: draft.techniquesText
          .split('\n')
          .map((text) => text.trim())
          .filter(Boolean),
        format: draft.format.trim(),
        source: draft.source.trim() || null,
        subtitle: draft.subtitle.trim() || null,
        scheduleNote: draft.scheduleNote.trim() || null,
        recommendations: draft.recommendations.trim() || null,
        facilitatorName: draft.facilitatorName.trim() || null,
        facilitatorBio: draft.facilitatorBio.trim() || null,
        level: draft.level.trim() || null,
        durationLabel: draft.durationLabel.trim() || null,
        outcomes,
        minSeverity: draft.minSeverity,
        maxSeverity: draft.maxSeverity,
        sessionCount: draft.sessions.length,
        sessionDurationMin: draft.sessionDurationMin,
        targetSpecialty: draft.targetSpecialty,
        sessions: draft.sessions.map((s, i) =>
          s.locked || course.protectedSessionNumbers?.includes(s.number)
            ? course.sessions.find((original) => original.number === s.number)
            : {
                number: s.number ?? i + 1,
                title: s.title.trim(),
                moduleIds: toModuleIds(s.moduleIds),
                durationMin: s.durationMin,
                objectives: s.objectives.filter((o) => o && o.trim()),
                agenda: s.agenda
                  .filter((a) => a && a.item && a.item.trim())
                  .map((a) => ({ item: a.item.trim(), minutes: Number(a.minutes) || 0 })),
                lessonPlan: s.lessonPlan,
                materials: s.materials,
              },
        ),
      })
      onClose()
    } catch (err) {
      // Giữ modal mở để không mất phần đã nhập — lỗi hiển thị ngay dưới form.
      setError(err?.message || 'Không lưu được chương trình điều trị.')
    } finally {
      setIsSaving(false)
    }
  }

  const descId = `${baseId}-desc`

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Block dismissal mid-save so a pending 422/403 still has a form to land on.
        if (!next && !isSaving) onClose()
      }}
    >
      <DialogContent
        hideClose
        aria-describedby={descId}
        className="flex max-w-3xl flex-col gap-0 overflow-hidden p-0"
      >
        <div className="flex items-start justify-between border-b border-slate-900/[0.06] p-4">
          <div>
            <DialogTitle className="text-lg font-semibold tracking-[-0.01em]">
              {isNew ? 'Soạn chương trình điều trị mới' : 'Chỉnh sửa chương trình điều trị'}
            </DialogTitle>
            <DialogDescription id={descId} className="mt-1 text-xs">
              Tên, mục tiêu lâm sàng, mức độ PHQ-9, chuyên môn và các phiên điều trị. Bài tập giao
              riêng cho từng bệnh nhân ở từng buổi.
            </DialogDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
          <p className="text-xs text-slate-500">
            <span className="text-red-600" aria-hidden="true">
              *
            </span>{' '}
            Trường bắt buộc.
          </p>
          {/* 1. Tên + 2. Mục tiêu lâm sàng */}
          <section className="space-y-3">
            <h4 className="text-sm font-bold text-[var(--color-muted)]">Chương trình điều trị</h4>
            <div className="space-y-1.5">
              <label htmlFor={`${baseId}-name`} className="text-sm font-medium">
                Tên chương trình điều trị{' '}
                <span className="text-red-600" aria-hidden="true">
                  *
                </span>
              </label>
              <Input
                id={`${baseId}-name`}
                required
                value={draft.title}
                onChange={(e) => update({ title: e.target.value })}
                placeholder="VD: CBT cho trầm cảm cấp độ trung bình"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`${baseId}-summary`} className="text-sm font-medium">
                Mục tiêu lâm sàng
              </label>
              <Textarea
                id={`${baseId}-summary`}
                value={draft.summary}
                onChange={(e) => update({ summary: e.target.value })}
                rows={3}
                placeholder="Chương trình này giúp bệnh nhân đạt điều gì sau khi hoàn thành?"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor={`${baseId}-count`} className="text-sm font-medium">
                  Số buổi{' '}
                  <span className="text-red-600" aria-hidden="true">
                    *
                  </span>
                </label>
                <Input
                  id={`${baseId}-count`}
                  required
                  type="number"
                  min={1}
                  max={20}
                  value={draft.sessionCount}
                  onChange={(e) => setSessionCount(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor={`${baseId}-duration`} className="text-sm font-medium">
                  Phút / buổi{' '}
                  <span className="text-red-600" aria-hidden="true">
                    *
                  </span>
                </label>
                <Input
                  id={`${baseId}-duration`}
                  required
                  type="number"
                  min={15}
                  max={180}
                  step={5}
                  value={draft.sessionDurationMin}
                  onChange={(e) => update({ sessionDurationMin: Number(e.target.value) || 50 })}
                />
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-sm font-bold text-[var(--color-muted)]">
              Thông tin giới thiệu chương trình
            </h4>
            <label htmlFor={`${baseId}-subtitle`} className="block space-y-1.5 text-sm font-medium">
              <span>Phụ đề</span>
              <Input
                id={`${baseId}-subtitle`}
                maxLength={500}
                value={draft.subtitle}
                onChange={(event) => update({ subtitle: event.target.value })}
                placeholder="Giới thiệu ngắn về lộ trình"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label htmlFor={`${baseId}-level`} className="block space-y-1.5 text-sm font-medium">
                <span>Cấp độ</span>
                <PresetField
                  id={`${baseId}-level`}
                  maxLength={100}
                  value={draft.level}
                  options={LEVEL_OPTIONS}
                  onChange={(level) => update({ level })}
                />
              </label>
              <label
                htmlFor={`${baseId}-duration-label`}
                className="block space-y-1.5 text-sm font-medium"
              >
                <span>Thời gian hoàn thành</span>
                <PresetField
                  id={`${baseId}-duration-label`}
                  maxLength={100}
                  value={draft.durationLabel}
                  options={DURATION_OPTIONS}
                  onChange={(durationLabel) => update({ durationLabel })}
                />
              </label>
            </div>
            <label htmlFor={`${baseId}-outcomes`} className="block space-y-1.5 text-sm font-medium">
              <span>Kết quả mong đợi</span>
              <Textarea
                id={`${baseId}-outcomes`}
                rows={4}
                value={draft.outcomesText}
                onChange={(event) => update({ outcomesText: event.target.value })}
                placeholder="Mỗi dòng một kết quả mong đợi, tối đa 20 dòng"
              />
            </label>
          </section>

          <section className="space-y-4">
            <h4 className="text-sm font-bold text-[var(--color-muted)]">
              Nội dung trang giới thiệu
            </h4>
            {[
              ['shortTitle', 'Tên rút gọn', 255],
              ['populationText', 'Đối tượng phù hợp (mỗi dòng một đối tượng)', 4000],
              ['techniquesText', 'Kỹ thuật áp dụng (mỗi dòng một kỹ thuật)', 4000],
              ['format', 'Hình thức buổi điều trị', 32],
              ['source', 'Nguồn tham khảo', 500],
              ['scheduleNote', 'Lịch trình và nhịp độ thực hành', 1000],
              ['recommendations', 'Khuyến nghị trước khi tham gia', 10000],
              ['facilitatorName', 'Tên người phụ trách / therapist', 200],
              ['facilitatorBio', 'Giới thiệu chuyên môn người phụ trách', 2000],
            ].map(([field, label, maxLength]) => (
              <div key={field} className="space-y-1.5">
                <label htmlFor={`${baseId}-${field}`} className="text-sm font-medium">
                  {label}
                </label>
                {field === 'format' ? (
                  <PresetField
                    id={`${baseId}-${field}`}
                    maxLength={maxLength}
                    value={draft[field]}
                    options={FORMAT_OPTIONS}
                    allowCustom={false}
                    onChange={(value) => update({ [field]: value })}
                  />
                ) : (
                  <>
                    {MULTI_OPTIONS[field] && (
                      <fieldset className="flex flex-wrap gap-3 rounded-lg border border-slate-200 p-3">
                        <legend className="sr-only">Chọn nhanh {label}</legend>
                        {MULTI_OPTIONS[field].map((option) => {
                          const selected = draft[field].split('\n').filter(Boolean)
                          return (
                            <label key={option} className="flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={selected.includes(option)}
                                onChange={(event) =>
                                  update({
                                    [field]: (event.target.checked
                                      ? [...selected, option]
                                      : selected.filter((item) => item !== option)
                                    ).join('\n'),
                                  })
                                }
                              />
                              {option}
                            </label>
                          )
                        })}
                      </fieldset>
                    )}
                    {['shortTitle', 'source', 'facilitatorName'].includes(field) ? (
                      <Input
                        id={`${baseId}-${field}`}
                        maxLength={maxLength}
                        value={draft[field]}
                        onChange={(event) => update({ [field]: event.target.value })}
                      />
                    ) : (
                      <Textarea
                        id={`${baseId}-${field}`}
                        rows={field === 'facilitatorBio' ? 4 : 3}
                        maxLength={maxLength}
                        value={draft[field]}
                        onChange={(event) => update({ [field]: event.target.value })}
                      />
                    )}
                  </>
                )}
              </div>
            ))}
            <p className="text-xs text-slate-500">
              Chỉ nhập lời chứng thực đã được cho phép công bố. Để trống nếu chưa có.
            </p>
          </section>

          {/* 3. Mức độ PHQ-9 */}
          <section className="space-y-3">
            <h4 className="text-sm font-bold text-[var(--color-muted)]">Mức độ PHQ-9 phù hợp</h4>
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
          </section>

          {/* 4. Chuyên môn mục tiêu */}
          <section className="space-y-3">
            <h4 className="text-sm font-bold text-[var(--color-muted)]">Chuyên môn mục tiêu</h4>
            <p className="text-xs text-slate-500">
              Thông tin hiển thị tại mục Khuyến nghị trên trang chi tiết. Bấm vào lựa chọn đang chọn
              để bỏ; có thể chọn nhiều chuyên môn.
            </p>
            <fieldset className="space-y-1.5">
              <legend className="sr-only">Chuyên môn mục tiêu</legend>
              <div className="flex flex-wrap gap-1.5">
                {[...new Set([...SPECIALTY_OPTIONS, ...draft.targetSpecialty])].map((s) => {
                  const on = draft.targetSpecialty.includes(s)
                  return (
                    <Button
                      key={s}
                      variant="ghost"
                      size="sm"
                      aria-pressed={on}
                      onClick={() => toggleSpecialty(s)}
                      className={cn(
                        'h-7 rounded-full border px-3 text-xs font-medium',
                        on
                          ? 'border-brand-600 bg-brand-600 text-white hover:bg-brand-700'
                          : 'border-[var(--color-border)] bg-white text-[var(--color-muted)] hover:border-brand-300 hover:bg-white hover:text-brand-700',
                      )}
                    >
                      {specialtyLabel(s)}
                    </Button>
                  )
                })}
              </div>
            </fieldset>
          </section>

          {/* 5. Danh sách buổi */}
          <section className="space-y-3">
            <h4 className="text-sm font-bold text-[var(--color-muted)]">
              Danh sách buổi ({draft.sessions.length})
            </h4>
            <p className="rounded bg-blue-50 px-3 py-2 text-xs text-blue-800">
              Mỗi buổi ghi <strong>mục tiêu</strong>, <strong>chương trình</strong> và (tuỳ chọn){' '}
              <strong>giáo án + tài liệu</strong> để bệnh nhân tự học, ôn lại. Bài tập không soạn
              sẵn ở đây — bác sĩ giao riêng cho từng bệnh nhân sau khi đánh giá tình trạng họ ở buổi
              đó.
            </p>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={draft.sessions.length >= 20}
                onClick={() => setSessionCount(draft.sessions.length + 1)}
              >
                <Plus className="mr-1 h-3.5 w-3.5" /> Thêm buổi
              </Button>
            </div>
            <div className="space-y-2">
              {draft.sessions.map((s, i) => (
                <fieldset
                  key={i}
                  disabled={s.locked || course.protectedSessionNumbers?.includes(s.number)}
                  className="min-w-0"
                >
                  {(s.locked || course.protectedSessionNumbers?.includes(s.number)) && (
                    <p className="mb-2 text-sm text-amber-800">
                      Buổi {s.number} đã diễn ra hoặc đang có lịch hẹn — giữ nguyên lịch sử.
                    </p>
                  )}
                  {isUnchangedLegacySession(s) && (
                    <p className="mb-2 text-xs text-slate-500">
                      Buổi {s.number} là dữ liệu cũ chưa gán module. Có thể giữ nguyên và thêm buổi
                      mới; chỉ cần chọn module khi chỉnh sửa nội dung buổi này nếu buổi chưa bị
                      khóa.
                    </p>
                  )}
                  <SessionEditCard
                    session={s}
                    isOpen={expanded === s.number}
                    onToggle={() => setExpanded(expanded === s.number ? null : s.number)}
                    onChange={(patch) => updateSession(i, patch)}
                    onRemove={() => {
                      if (s.locked || course.protectedSessionNumbers?.includes(s.number)) return
                      setDraft((current) => ({
                        ...current,
                        sessionCount: current.sessions.length - 1,
                        sessions: current.sessions.filter((item) => item.number !== s.number),
                      }))
                    }}
                    canRemove={draft.sessions.length > 1 && !s.locked}
                  />
                </fieldset>
              ))}
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/[0.06] bg-slate-50/80 p-4">
          <div className="min-w-0 flex-1 text-xs">
            {error ? (
              <span className="flex items-center gap-1.5 rounded bg-red-50 px-2 py-1.5 text-red-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {error}
              </span>
            ) : (
              <span className="text-[var(--color-muted)]">
                Thay đổi chỉ lưu vào kho của bạn, không ảnh hưởng bản gốc trong thư viện.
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
      </DialogContent>
    </Dialog>
  )
}

/** Một phiên điều trị có sẵn để sửa nhanh trong modal. */
function SessionEditCard({ session, isOpen, onToggle, onChange, onRemove, canRemove }) {
  const objectives = session.objectives || []
  const agenda = session.agenda || []

  return (
    <div className="rounded-lg border border-[var(--color-border)]">
      <div className="flex items-center gap-2 p-2.5">
        <GripVertical className="h-4 w-4 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
          {session.number}
        </div>
        <span className="text-red-600" aria-hidden="true">
          *
        </span>
        <Input
          required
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
        <div className="border-t p-3">
          <p className="mb-2 text-xs text-slate-500">
            Nội dung can thiệp CBT{' '}
            <span className="text-red-600" aria-hidden="true">
              *
            </span>
            <span className="sr-only"> (bắt buộc)</span> — chọn ít nhất một module.
          </p>
          <SessionModuleSelect
            value={session.moduleIds || []}
            onChange={(moduleIds) => onChange(updateSessionModules(session, moduleIds))}
          />
        </div>
      )}
      {isOpen && (
        <Tabs defaultValue="plan" className="border-t bg-brand-50/20 p-3">
          <TabsList className="mb-3">
            <TabsTrigger value="plan" className="gap-1.5 text-xs">
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              Mục tiêu & agenda
            </TabsTrigger>
            <TabsTrigger value="content" className="gap-1.5 text-xs">
              <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
              Kế hoạch can thiệp & tài liệu
              {session.lessonPlan || session.materials?.length ? (
                <>
                  <span className="ml-1 h-1.5 w-1.5 rounded-full bg-brand-600" aria-hidden="true" />
                  <span className="sr-only">(đã có nội dung)</span>
                </>
              ) : null}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="content" className="mt-0">
            <SessionContentEditor session={session} onChange={onChange} />
          </TabsContent>
          <TabsContent value="plan" className="mt-0 space-y-4">
            <fieldset className="space-y-1.5">
              <div className="flex items-center justify-between">
                <legend className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]">
                  <Target className="h-3.5 w-3.5" aria-hidden="true" />
                  Mục tiêu phiên điều trị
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
                  Chưa có mục tiêu — bệnh nhân sẽ không biết phiên điều trị nhằm mục đích gì.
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
                  Chương trình phiên điều trị (agenda)
                  <span className="block font-normal">
                    Phút được gợi ý khi chọn module theo thời lượng buổi; có thể sửa lại.
                  </span>
                </legend>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange({ agenda: [...agenda, { item: '', minutes: 10 }] })}
                  className="h-6 text-xs"
                >
                  <Plus className="mr-1 h-3 w-3" /> Thêm
                </Button>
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
            </fieldset>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
