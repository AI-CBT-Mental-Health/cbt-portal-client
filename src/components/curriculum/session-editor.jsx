/**
 * @file SessionEditor — collapsible editor cho 1 buổi học trong curriculum builder.
 *
 * HYBRID pattern (A + C):
 * - Mặc định: title + description (OPTION A — linh hoạt, skip được)
 * - Mở rộng: objectives, agenda (OPTION C — có cấu trúc)
 * - Nút "Tạo từ mẫu" mở SessionTemplateModal để pre-fill đầy đủ
 *
 * KHÔNG có ô "Homework": giáo trình chỉ mô tả cấu trúc buổi học. Bài tập giao
 * riêng cho từng bệnh nhân ở từng buổi — xem
 * `src/features/treatment/domain/homeworkPolicy.js`.
 *
 * Pure controlled component — mọi thay đổi qua onChange(session) callback.
 */

import {
  ChevronDown,
  ChevronUp,
  Clock,
  GripVertical,
  ListChecks,
  Plus,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react'
import { useId, useState } from 'react'

import { Badge, Button, Card, CardContent, FileUpload, Input, Textarea } from '@/components/ui'
import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {object} props.session - { number, title, description, durationMin, objectives, agenda }
 * @param {function} props.onChange - (patch) => void — patch merged vào session
 * @param {function} props.onRemove - () => void
 * @param {function} [props.onOpenTemplate] - () => void — mở SessionTemplateModal
 * @param {boolean} [props.isExpanded] - controlled expand state
 * @param {function} [props.onToggle] - () => void
 * @param {string} [props.attachmentScopeId] - id curriculum để khoá tài liệu theo buổi
 */
export function SessionEditor({
  session,
  onChange,
  onRemove,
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
  const totalMinutes = agenda.reduce((sum, a) => sum + (Number(a.minutes) || 0), 0)
  const minutesWarning =
    session.durationMin && totalMinutes > 0 && Math.abs(totalMinutes - session.durationMin) > 5

  // Unique ids cho các label/control — component render trong map, không được dùng id tĩnh.
  const baseId = useId()
  const descriptionId = `${baseId}-description`
  const objectiveLegendId = `${baseId}-objectives`
  const agendaLegendId = `${baseId}-agenda`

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

          {/* Ghi chú lâm sàng: giáo trình KHÔNG soạn sẵn bài tập. Mỗi buổi có
              bệnh nhân khác nhau nên bài tập phải bám tình trạng họ — bác sĩ giao
              riêng ở `/therapist/assignments` hoặc ngay trong lịch buổi hẹn. */}
          <p className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
            Buổi học này <strong>không gán bài tập sẵn</strong>. Bài tập sẽ giao
            riêng cho từng bệnh nhân sau khi đánh giá tình trạng họ tại buổi đó.
          </p>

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
