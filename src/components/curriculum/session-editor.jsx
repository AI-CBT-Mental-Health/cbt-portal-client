/**
 * @file SessionEditor — collapsible editor cho 1 buổi học trong curriculum builder.
 *
 * HYBRID pattern (A + C):
 * - Mặc định: title + description (OPTION A — linh hoạt, skip được)
 * - Mở rộng: objectives, agenda, homework (OPTION C — có cấu trúc)
 * - Nút "Tạo từ mẫu" mở SessionTemplateModal để pre-fill đầy đủ
 *
 * Pure controlled component — mọi thay đổi qua onChange(session) callback.
 */

import { useId, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  GripVertical,
  ListChecks,
  Plus,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react'

import { Badge, Button, Card, CardContent, FileUpload, Input, Textarea } from '@/components/ui'
import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {object} props.session - { number, title, description, durationMin, objectives, agenda, homework }
 * @param {function} props.onChange - (patch) => void — patch merged vào session
 * @param {function} props.onRemove - () => void
 * @param {object[]} [props.handouts] - danh sách handouts để chọn homework
 * @param {function} [props.onOpenTemplate] - () => void — mở SessionTemplateModal
 * @param {boolean} [props.isExpanded] - controlled expand state
 * @param {function} [props.onToggle] - () => void
 * @param {string} [props.attachmentScopeId] - id curriculum để khoá tài liệu theo buổi
 */
export function SessionEditor({
  session,
  onChange,
  onRemove,
  handouts = [],
  onOpenTemplate,
  isExpanded: controlledExpanded,
  onToggle: controlledToggle,
  attachmentScopeId,
}) {
  const [internalExpanded, setInternalExpanded] = useState(false)
  const isControlled = controlledExpanded !== undefined
  const isExpanded = isControlled ? controlledExpanded : internalExpanded
  const toggle = isControlled ? controlledToggle : () => setInternalExpanded((v) => !v)

  const objectives = session.objectives || []
  const agenda = session.agenda || []
  const homework = session.homework || []
  const totalMinutes = agenda.reduce((sum, a) => sum + (Number(a.minutes) || 0), 0)
  const minutesWarning =
    session.durationMin && totalMinutes > 0 && Math.abs(totalMinutes - session.durationMin) > 5

  // Unique ids cho các label/control — component render trong map, không được dùng id tĩnh.
  const baseId = useId()
  const descriptionId = `${baseId}-description`
  const objectiveLegendId = `${baseId}-objectives`
  const agendaLegendId = `${baseId}-agenda`
  const homeworkLegendId = `${baseId}-homework`

  return (
    <Card
      className={cn(
        'overflow-hidden border-l-4 transition-all',
        isExpanded ? 'border-l-brand-500' : 'border-l-brand-300',
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 p-3">
        <GripVertical className="h-4 w-4 cursor-grab text-[var(--color-muted)]" />
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-eduwell text-sm font-bold text-white shadow-glow-brand">
          {session.number}
        </div>
        <div className="flex-1 min-w-0">
          <Input
            value={session.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder={`Tiêu đề Buổi ${session.number}...`}
            className="h-9 border-transparent bg-transparent px-2 font-semibold focus-visible:bg-[var(--color-surface)]"
          />
        </div>
        <div className="hidden items-center gap-2 sm:flex">
          <div className="flex items-center gap-1 text-xs text-[var(--color-muted)]">
            <Clock className="h-3 w-3" />
            <Input
              type="number"
              value={session.durationMin || 50}
              onChange={(e) => onChange({ durationMin: Number(e.target.value) })}
              className="h-7 w-14 px-1 text-center text-xs"
              min="15"
              max="180"
              step="5"
            />
            <span>phút</span>
          </div>
          {objectives.length > 0 && (
            <Badge variant="info" className="text-[10px]">
              {objectives.length} mục tiêu
            </Badge>
          )}
          {agenda.length > 0 && (
            <Badge variant="brand" className="text-[10px]">
              {agenda.length} agenda
            </Badge>
          )}
          {homework.length > 0 && (
            <Badge variant="success" className="text-[10px]">
              {homework.length} bài tập
            </Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          aria-label={isExpanded ? 'Thu gọn' : 'Mở rộng'}
          className="h-8 w-8"
        >
          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
        {onRemove && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            aria-label="Xóa buổi"
            className="h-8 w-8 text-red-500 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Expanded body */}
      {isExpanded && (
        <CardContent className="space-y-4 border-t bg-brand-50/30 pt-4">
          {/* Description (OPTION A) */}
          <div className="space-y-1.5">
            <label htmlFor={descriptionId} className="text-xs font-semibold text-[var(--color-muted)]">
              Mô tả buổi học (tùy chọn)
            </label>
            <Textarea
              id={descriptionId}
              value={session.description || ''}
              onChange={(e) => onChange({ description: e.target.value })}
              placeholder="Tóm tắt nội dung buổi học cho bệnh nhân..."
              rows={2}
              className="text-sm"
            />
          </div>

          {/* Objectives */}
          <fieldset className="space-y-1.5">
            <div className="flex items-center justify-between">
              <legend
                id={objectiveLegendId}
                className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]"
              >
                <Target className="h-3 w-3" />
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
            <div className="space-y-1.5">
              {objectives.length === 0 && (
                <p className="text-xs italic text-[var(--color-muted)]">
                  Chưa có mục tiêu — bệnh nhân sẽ không biết buổi học nhằm mục đích gì.
                </p>
              )}
              {objectives.map((obj, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-brand-500">•</span>
                  <Input
                    value={obj}
                    onChange={(e) => {
                      const next = [...objectives]
                      next[i] = e.target.value
                      onChange({ objectives: next })
                    }}
                    placeholder={`Mục tiêu ${i + 1}...`}
                    className="h-8 text-sm"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onChange({ objectives: objectives.filter((_, j) => j !== i) })}
                    className="h-7 w-7 text-[var(--color-muted)] hover:text-red-500"
                    aria-label="Xóa mục tiêu"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </fieldset>

          {/* Agenda */}
          <fieldset className="space-y-1.5">
            <div className="flex items-center justify-between">
              <legend
                id={agendaLegendId}
                className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]"
              >
                <ListChecks className="h-3 w-3" />
                Agenda (phân bổ thời gian)
              </legend>
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'text-xs font-bold',
                    minutesWarning ? 'text-amber-600' : 'text-emerald-600',
                  )}
                >
                  {totalMinutes}/{session.durationMin || 50} phút
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    onChange({
                      agenda: [...agenda, { item: '', minutes: 10 }],
                    })
                  }
                  className="h-6 text-xs"
                >
                  <Plus className="mr-1 h-3 w-3" /> Thêm
                </Button>
              </div>
            </div>
            {agenda.length === 0 && (
              <p className="text-xs italic text-[var(--color-muted)]">
                Chưa có agenda — bác sĩ/bệnh nhân không biết phân bổ thời gian.
              </p>
            )}
            <div className="space-y-1.5">
              {agenda.map((a, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-6 text-center text-xs text-[var(--color-muted)]">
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
                  />
                  <Input
                    type="number"
                    value={a.minutes}
                    onChange={(e) => {
                      const next = [...agenda]
                      next[i] = { ...next[i], minutes: Number(e.target.value) }
                      onChange({ agenda: next })
                    }}
                    className="h-8 w-16 text-center text-sm"
                    min="1"
                    max="120"
                  />
                  <span className="text-xs text-[var(--color-muted)]">phút</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      onChange({ agenda: agenda.filter((_, j) => j !== i) })
                    }
                    className="h-7 w-7 text-[var(--color-muted)] hover:text-red-500"
                    aria-label="Xóa agenda"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
            {minutesWarning && (
              <p className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-700">
                Tổng agenda ({totalMinutes} phút) lệch so với duration ({session.durationMin} phút) — nên
                điều chỉnh để khớp.
              </p>
            )}
          </fieldset>

          {/* Homework */}
          <fieldset className="space-y-1.5">
            <div className="flex items-center justify-between">
              <legend
                id={homeworkLegendId}
                className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]"
              >
                <FileText className="h-3 w-3" />
                Homework (handouts cho bệnh nhân)
              </legend>
            </div>
            {handouts.length === 0 ? (
              <p className="text-xs italic text-[var(--color-muted)]">
                Không có handouts trong thư viện. Có thể bỏ qua.
              </p>
            ) : (
              <>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {handouts.map((h) => {
                    const checked = homework.some((x) => x.handoutId === h.id)
                    const handoutCheckboxId = `${baseId}-handout-${h.id}`
                    return (
                      <label
                        key={h.id}
                        htmlFor={handoutCheckboxId}
                        className={cn(
                          'flex cursor-pointer items-start gap-2 rounded-md border p-2 text-xs transition',
                          checked
                            ? 'border-brand-400 bg-brand-50'
                            : 'border-[var(--color-border)] hover:border-brand-300 hover:bg-brand-50/30',
                        )}
                      >
                        <span className="sr-only">{h.title}</span>
                        <input
                          id={handoutCheckboxId}
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            if (checked) {
                              onChange({
                                homework: homework.filter((x) => x.handoutId !== h.id),
                              })
                            } else {
                              onChange({
                                homework: [
                                  ...homework,
                                  { handoutId: h.id, title: h.title },
                                ],
                              })
                            }
                          }}
                          className="mt-0.5 accent-brand-500"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="truncate font-semibold">{h.title}</div>
                          <div className="truncate text-[10px] text-[var(--color-muted)]">
                            {h.category}
                          </div>
                        </div>
                      </label>
                    )
                  })}
                </div>
                {homework.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {homework.map((h, i) => (
                      <Badge key={i} variant="success" className="text-[10px]">
                        <FileText className="mr-1 h-2.5 w-2.5" /> {h.title}
                      </Badge>
                    ))}
                  </div>
                )}
              </>
            )}
          </fieldset>

          {/* Tài liệu đính kèm — therapist tải lên ảnh/video/PDF/Word/Excel
              cho buổi này. File nằm ở IndexedDB, khóa theo
              scopeId = `${scopeId ?? 'draft'}-${session.number}` nên các buổi
              khác nhau không đè lên nhau. */}
          <FileUpload
            scope="session"
            scopeId={`${attachmentScopeId ?? 'draft'}-${session.number}`}
            label="Tài liệu buổi học"
            hint="Slide, tài liệu in, video minh hoạ. Bệnh nhân có thể xem trước phần này."
          />

          {/* Template button */}
          {onOpenTemplate && (
            <div className="flex justify-end border-t pt-3">
              <Button variant="outline" size="sm" onClick={onOpenTemplate}>
                <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                Tạo từ mẫu Brief CBT
              </Button>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
