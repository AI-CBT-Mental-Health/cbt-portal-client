/**
 * @file QuestionShell — shared wrapper cho tất cả QuestionEditor.
 *
 * Cung cấp:
 * - Card với header (type label + points input + delete)
 * - Prompt textarea (shared)
 * - Explanation textarea (shared, collapsible)
 * - Media upload (image/audio/video, shared)
 * - Color theme picker (shared)
 */

import { useId, useState } from 'react'
import { ChevronDown, ChevronUp, Image as ImageIcon, Music, Palette, Sparkles, Trash2, Video } from 'lucide-react'

import { Badge, Button, Card, CardContent, Input, Textarea } from '@/components/ui'
import { TYPE_LABELS } from '@/features/quiz/domain/quizSchema'
import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {object} props.question
 * @param {string} props.type
 * @param {function} props.onChange - (patch) => void
 * @param {function} props.onRemove
 * @param {number} props.index
 * @param {React.ReactNode} props.children - type-specific fields
 */
export function QuestionShell({ question, type, onChange, onRemove, index, children }) {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const uid = useId()
  const pointsId = `${uid}-points`
  const promptId = `${uid}-prompt`
  const explanationId = `${uid}-explanation`
  const mediaImageId = `${uid}-media-image`
  const mediaAudioId = `${uid}-media-audio`
  const mediaVideoId = `${uid}-media-video`
  const themePrimaryId = `${uid}-theme-primary`
  const themeAccentId = `${uid}-theme-accent`
  const label = TYPE_LABELS[type] || { label: type, icon: '?' }

  return (
    <Card className="overflow-hidden border-l-4 border-l-brand-400">
      {/* Header */}
      <div className="flex items-center gap-2 border-b bg-brand-50/40 p-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-eduwell text-sm text-white shadow-glow-brand">
          {label.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">{label.label}</span>
            <Badge variant="info" className="text-[10px]">
              Câu {index + 1}
            </Badge>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <label htmlFor={pointsId} className="text-xs text-[var(--color-muted)]">Điểm:</label>
          <Input
            id={pointsId}
            type="number"
            value={question.points || 1}
            onChange={(e) => onChange({ points: Number(e.target.value) })}
            className="h-7 w-14 px-1 text-center text-xs"
            min="0"
            max="100"
          />
        </div>
        {onRemove && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            aria-label="Xóa câu hỏi"
            className="h-8 w-8 text-red-500 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      <CardContent className="space-y-3 p-4">
        {/* Prompt */}
        <div className="space-y-1.5">
          <label htmlFor={promptId} className="text-xs font-semibold text-[var(--color-muted)]">Câu hỏi *</label>
          <Textarea
            id={promptId}
            value={question.prompt}
            onChange={(e) => onChange({ prompt: e.target.value })}
            placeholder="Nhập câu hỏi..."
            rows={2}
            className="text-sm"
          />
        </div>

        {/* Type-specific fields */}
        {children}

        {/* Advanced: explanation + media + theme */}
        <div className="border-t pt-2">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex w-full items-center justify-between text-xs font-semibold text-[var(--color-muted)] hover:text-brand-700"
          >
            <span className="flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              Nâng cao (giải thích, hình ảnh, theme)
            </span>
            {showAdvanced ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
          {showAdvanced && (
            <div className="mt-2 space-y-2">
              <div className="space-y-1.5">
                <label htmlFor={explanationId} className="text-xs font-semibold text-[var(--color-muted)]">Giải thích đáp án</label>
                <Textarea
                  id={explanationId}
                  value={question.explanation || ''}
                  onChange={(e) => onChange({ explanation: e.target.value })}
                  placeholder="Giải thích chi tiết khi học viên trả lời sai..."
                  rows={2}
                  className="text-sm"
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <MediaField
                  id={mediaImageId}
                  label="Hình ảnh"
                  icon={<ImageIcon className="h-3 w-3" />}
                  value={question.media?.image}
                  onChange={(v) =>
                    onChange({ media: { ...(question.media || {}), image: v } })
                  }
                />
                <MediaField
                  id={mediaAudioId}
                  label="Audio"
                  icon={<Music className="h-3 w-3" />}
                  value={question.media?.audio}
                  onChange={(v) =>
                    onChange({ media: { ...(question.media || {}), audio: v } })
                  }
                />
                <MediaField
                  id={mediaVideoId}
                  label="Video"
                  icon={<Video className="h-3 w-3" />}
                  value={question.media?.video}
                  onChange={(v) =>
                    onChange({ media: { ...(question.media || {}), video: v } })
                  }
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor={themePrimaryId} className="flex items-center gap-1 text-xs font-semibold text-[var(--color-muted)]">
                    <Palette className="h-3 w-3" /> Màu chính
                  </label>
                  <Input
                    id={themePrimaryId}
                    type="color"
                    value={question.theme?.primary || '#dc8cdb'}
                    onChange={(e) =>
                      onChange({ theme: { ...(question.theme || {}), primary: e.target.value } })
                    }
                    className="h-8 w-full p-1"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor={themeAccentId} className="flex items-center gap-1 text-xs font-semibold text-[var(--color-muted)]">
                    <Palette className="h-3 w-3" /> Màu phụ
                  </label>
                  <Input
                    id={themeAccentId}
                    type="color"
                    value={question.theme?.accent || '#f6bf9f'}
                    onChange={(e) =>
                      onChange({ theme: { ...(question.theme || {}), accent: e.target.value } })
                    }
                    className="h-8 w-full p-1"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function MediaField({ id, label, icon, value, onChange }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="flex items-center gap-1 text-xs font-semibold text-[var(--color-muted)]">
        {icon} {label}
      </label>
      <Input
        id={id}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder="URL hoặc /path"
        className="h-8 text-xs"
      />
    </div>
  )
}

export function OptionList({ options, correctId, onChange, allowMultiple = false }) {
  return (
    <div className="space-y-1.5">
      {options.map((opt, i) => {
        const isCorrect = allowMultiple
          ? correctId?.includes(opt.id)
          : correctId === opt.id
        return (
          <div key={opt.id} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (allowMultiple) {
                  const current = correctId || []
                  if (current.includes(opt.id)) {
                    onChange(current.filter((id) => id !== opt.id))
                  } else {
                    onChange([...current, opt.id])
                  }
                } else {
                  onChange(opt.id)
                }
              }}
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition',
                isCorrect
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-[var(--color-border)] text-[var(--color-muted)] hover:border-emerald-300',
              )}
              aria-label={isCorrect ? 'Đáp án đúng' : 'Đặt làm đáp án đúng'}
            >
              {String.fromCharCode(65 + i)}
            </button>
            <Input
              value={opt.text}
              onChange={(e) => {
                const next = [...options]
                next[i] = { ...next[i], text: e.target.value }
                onChange({ options: next })
              }}
              placeholder={`Đáp án ${String.fromCharCode(65 + i)}...`}
              className="h-8 flex-1 text-sm"
            />
            {options.length > 2 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onChange({ options: options.filter((_, j) => j !== i) })}
                className="h-7 w-7 text-[var(--color-muted)] hover:text-red-500"
                aria-label="Xóa đáp án"
              >
                ×
              </Button>
            )}
          </div>
        )
      })}
      {options.length < 8 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            onChange({
              options: [
                ...options,
                { id: `${options[0]?.id || 'q'}-o${options.length + 1}-${Date.now()}`, text: '' },
              ],
            })
          }
          className="h-7 text-xs"
        >
          + Thêm đáp án
        </Button>
      )}
    </div>
  )
}
