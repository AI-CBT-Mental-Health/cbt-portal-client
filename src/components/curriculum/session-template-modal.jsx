/**
 * @file SessionTemplateModal — modal hiển thị OPTION C (form đầy đủ objectives/agenda/homework).
 *
 * 2 chế độ:
 * - Pick from library: chọn template có sẵn → auto-fill
 * - Manual: tự điền form
 *
 * Validation: tổng(agenda.minutes) ≈ session.duration (cảnh báo nếu lệch > 5 phút)
 */

import { useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Library,
  ListChecks,
  Plus,
  Sparkles,
  Target,
  X,
} from 'lucide-react'

import { apiFetch } from '@/core/http/httpClient'
import { Badge, Button, Card, CardContent, Input, Textarea } from '@/components/ui'
import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {function} props.onApply - (filledSession) => void
 * @param {object} props.currentSession - session hiện tại (number, durationMin)
 * @param {object[]} [props.handouts] - danh sách handouts (nếu đã load sẵn)
 */
export function SessionTemplateModal({ open, onClose, onApply, currentSession, handouts: providedHandouts }) {
  const [mode, setMode] = useState('library') // 'library' | 'manual'
  const [selectedTemplateId, setSelectedTemplateId] = useState(null)
  const [pickedSession, setPickedSession] = useState(null)

  // Manual form state
  const [objectives, setObjectives] = useState([])
  const [agenda, setAgenda] = useState([])
  const [homework, setHomework] = useState([])
  const [description, setDescription] = useState('')

  const { data: templatesData } = useQuery({
    queryKey: ['curriculum-templates'],
    queryFn: () => apiFetch('curriculum-templates'),
    enabled: open && mode === 'library',
    staleTime: 60 * 60 * 1000,
  })

  const { data: handoutsData } = useQuery({
    queryKey: ['handouts', 'modal'],
    queryFn: () => apiFetch('handouts'),
    enabled: open && !providedHandouts,
    staleTime: 5 * 60 * 1000,
  })

  const templates = templatesData?.templates || []
  const handouts = providedHandouts || handoutsData?.handouts || []

  // Unique ids cho các label/control trong manual form (modal có thể mở nhiều lần).
  const baseId = useId()
  const descriptionId = `${baseId}-description`
  const objectiveLegendId = `${baseId}-objectives`
  const agendaLegendId = `${baseId}-agenda`

  if (!open) return null

  const totalMinutes = agenda.reduce((sum, a) => sum + (Number(a.minutes) || 0), 0)
  const minutesWarning =
    currentSession?.durationMin && totalMinutes > 0 && Math.abs(totalMinutes - currentSession.durationMin) > 5

  const handleSelectTemplate = (tpl) => {
    setSelectedTemplateId(tpl.id)
    setPickedSession(null)
  }

  const handlePickSession = (s) => {
    setPickedSession(s)
    setDescription(s.description || '')
    setObjectives([...(s.objectives || [])])
    setAgenda([...(s.agenda || []).map((a) => ({ ...a }))])
    setHomework([...(s.homework || []).map((h) => ({ ...h }))])
  }

  const handleApply = () => {
    const payload = mode === 'library' && pickedSession
      ? {
          title: pickedSession.title,
          description: pickedSession.description,
          durationMin: pickedSession.durationMin,
          objectives: [...(pickedSession.objectives || [])],
          agenda: [...(pickedSession.agenda || [])],
          homework: [...(pickedSession.homework || [])],
        }
      : {
          description,
          objectives,
          agenda,
          homework,
        }
    onApply(payload)
    handleClose()
  }

  const handleClose = () => {
    setMode('library')
    setSelectedTemplateId(null)
    setPickedSession(null)
    setObjectives([])
    setAgenda([])
    setHomework([])
    setDescription('')
    onClose()
  }

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId)

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- lớp phủ nền chỉ bắt click để đóng modal; phần tương tác thật nằm trong `Card` bên dưới (nút đóng + Escape).
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={handleClose}
    >
      <Card
        className="max-h-[90vh] w-full max-w-3xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') handleClose()
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b p-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-500" />
            <h3 className="text-lg font-bold">
              Tạo nội dung Buổi {currentSession?.number} từ mẫu
            </h3>
          </div>
          <Button variant="ghost" size="icon" onClick={handleClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b bg-brand-50/30 p-2">
          <button
            onClick={() => setMode('library')}
            className={cn(
              'flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition',
              mode === 'library'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-[var(--color-muted)] hover:text-brand-700',
            )}
          >
            <Library className="h-3.5 w-3.5" />
            Chọn từ thư viện
          </button>
          <button
            onClick={() => setMode('manual')}
            className={cn(
              'flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition',
              mode === 'manual'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-[var(--color-muted)] hover:text-brand-700',
            )}
          >
            <FileText className="h-3.5 w-3.5" />
            Tự điền thủ công
          </button>
        </div>

        {/* Body */}
        <CardContent className="max-h-[60vh] space-y-3 overflow-y-auto p-4">
          {mode === 'library' ? (
            <>
              {/* Template list */}
              <div className="space-y-2">
                <p className="text-xs text-[var(--color-muted)]">
                  Chọn 1 mẫu giáo trình Brief CBT → chọn buổi học phù hợp với Buổi {currentSession?.number}.
                </p>
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className={cn(
                      'rounded-lg border p-3 transition',
                      selectedTemplateId === tpl.id
                        ? 'border-brand-500 bg-brand-50'
                        : 'border-[var(--color-border)] hover:border-brand-300',
                    )}
                  >
                    <button
                      onClick={() => handleSelectTemplate(tpl)}
                      className="flex w-full items-start justify-between gap-2 text-left"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold">{tpl.name}</h4>
                          <Badge variant="info" className="text-[10px]">
                            {tpl.sessionCount} buổi
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-[var(--color-muted)]">
                          {tpl.description}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {tpl.techniques?.slice(0, 4).map((tk) => (
                            <Badge key={tk} variant="brand" className="text-[10px]">
                              {tk}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <ChevronRight
                        className={cn(
                          'h-4 w-4 shrink-0 transition',
                          selectedTemplateId === tpl.id ? 'rotate-90 text-brand-500' : 'text-[var(--color-muted)]',
                        )}
                      />
                    </button>

                    {/* Session list when expanded */}
                    {selectedTemplateId === tpl.id && (
                      <div className="mt-3 space-y-1.5 border-t pt-2">
                        {tpl.sessions.map((s) => (
                          <button
                            key={s.number}
                            onClick={() => handlePickSession(s)}
                            className={cn(
                              'flex w-full items-start gap-2 rounded-md border p-2 text-left text-xs transition',
                              pickedSession?.number === s.number
                                ? 'border-brand-500 bg-white'
                                : 'border-[var(--color-border)] hover:border-brand-300 hover:bg-white/50',
                            )}
                          >
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-eduwell text-[10px] font-bold text-white">
                              {s.number}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="truncate font-semibold">{s.title}</div>
                              <div className="text-[10px] text-[var(--color-muted)]">
                                {s.objectives?.length || 0} mục tiêu ·{' '}
                                {s.agenda?.length || 0} agenda ·{' '}
                                {s.homework?.length || 0} bài tập
                              </div>
                            </div>
                            {pickedSession?.number === s.number && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              {/* Manual form */}
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor={descriptionId} className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]">
                    <FileText className="h-3 w-3" />
                    Mô tả
                  </label>
                  <Textarea
                    id={descriptionId}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Mô tả ngắn buổi học..."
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
                      <Target className="h-3 w-3" /> Mục tiêu
                    </legend>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setObjectives([...objectives, ''])}
                      className="h-6 text-xs"
                    >
                      <Plus className="mr-1 h-3 w-3" /> Thêm
                    </Button>
                  </div>
                  {objectives.map((o, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-brand-500">•</span>
                      <Input
                        value={o}
                        onChange={(e) => {
                          const next = [...objectives]
                          next[i] = e.target.value
                          setObjectives(next)
                        }}
                        placeholder={`Mục tiêu ${i + 1}...`}
                        className="h-8 text-sm"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setObjectives(objectives.filter((_, j) => j !== i))}
                        className="h-7 w-7 text-[var(--color-muted)] hover:text-red-500"
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </fieldset>

                {/* Agenda */}
                <fieldset className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <legend
                      id={agendaLegendId}
                      className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)]"
                    >
                      <ListChecks className="h-3 w-3" /> Agenda
                    </legend>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setAgenda([...agenda, { item: '', minutes: 10 }])}
                      className="h-6 text-xs"
                    >
                      <Plus className="mr-1 h-3 w-3" /> Thêm
                    </Button>
                  </div>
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
                          setAgenda(next)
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
                          setAgenda(next)
                        }}
                        className="h-8 w-16 text-center text-sm"
                      />
                      <span className="text-xs text-[var(--color-muted)]">phút</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setAgenda(agenda.filter((_, j) => j !== i))}
                        className="h-7 w-7 text-[var(--color-muted)] hover:text-red-500"
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </fieldset>
              </div>
            </>
          )}

          {/* Validation warning */}
          {minutesWarning && (
            <div className="flex items-start gap-2 rounded-md bg-amber-50 p-2 text-xs text-amber-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Tổng agenda ({totalMinutes} phút) lệch so với duration ({currentSession?.durationMin} phút) —
                nên điều chỉnh.
              </span>
            </div>
          )}
        </CardContent>

        {/* Footer */}
        <div className="flex items-center justify-between border-t bg-brand-50/30 p-4">
          <div className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
            <Clock className="h-3.5 w-3.5" />
            Buổi {currentSession?.number} · {currentSession?.durationMin || 50} phút
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleClose}>
              Hủy
            </Button>
            <Button
              variant="brand"
              onClick={handleApply}
              disabled={mode === 'library' && !pickedSession}
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              Áp dụng
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
