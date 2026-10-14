/**
 * @file QuestionShell — shared wrapper cho 14 QuestionEditor.
 *
 * Phase 7b: editorial redesign để match /therapist/assignments và không còn
 * trông "AI generated" (Card border-l-4 brand-400 + bg-brand-50/40 header +
 * icon tròn bg-eduwell + color picker + 3 media input + "Nâng cao" toggle —
 * quá nhiều thành phần ngang hàng, không có visual hierarchy).
 *
 * Layout mới:
 *
 *   ┌──────────────────────────────────────────────────────────────┐
 *   │ TOP BAR (inline editorial)                                   │
 *   │   [icon] MCQ (1 đáp án) · Câu 1   Điểm: [1]   Xoá           │
 *   ├──────────────────────────────────────────────────────────────┤
 *   │ PROMPT — label uppercase, textarea serif 16px                │
 *   ├──────────────────────────────────────────────────────────────┤
 *   │ {children} — type-specific fields                             │
 *   ├──────────────────────────────────────────────────────────────┤
 *   │ ADVANCED (2-col grid)                                        │
 *   │   [Giải thích]   [Media: ảnh / audio / video]                │
 *   │   [Hình ảnh]     [Theme: màu chính / phụ]                    │
 *   │   [Audio]                                                    
 *   │   [Video]                                                    
 *   └──────────────────────────────────────────────────────────────┘
 *
 * Khác biệt vs. version cũ:
 *  - Border-l-4 brand-400 / bg-brand-50/40 / icon tròn bg-eduwell
 *    shadow-glow-brand → bỏ. Thay bằng border-top 1px slate-200 + top bar
 *    inline-link editorial (icon + label + meta + điểm + xoá).
 *  - "Nâng cao" toggle (showAdvanced) → hiện luôn (không collapse). 14
 *    editor đều cần explanation + media; collapse làm user bỏ sót.
 *  - 3 media + 2 color picker nằm dọc → 2-col grid (1 bên media 1 bên
 *    theme + explanation).
 *  - "Câu hỏi *" / "Giải thích đáp án" / label text-xs font-semibold
 *    text-[var(--color-muted)] → label uppercase tracking-[0.14em] (match
 *    pattern Editor / QuestionBankPage).
 */

import { Image as ImageIcon, Music, Trash2, Video } from 'lucide-react'
import { useId } from 'react'

import { Input, Textarea } from '@/components/ui'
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
    <div
      data-testid={`question-editor-${type}`}
      className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]"
    >
      {/* Top bar — inline editorial */}
      <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-[var(--color-border)] px-4 py-3">
        <div className="flex items-baseline gap-2">
          <span aria-hidden="true" className="text-[16px]">
            {label.icon}
          </span>
          <span
            className="text-[15px] font-medium text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {label.label}
          </span>
          <span className="text-[11px] uppercase tracking-[0.14em] text-slate-500">
            · Câu {index + 1}
          </span>
        </div>

        <div className="ml-auto flex items-center gap-4 text-[12px]">
          <label
            htmlFor={pointsId}
            className="flex items-center gap-2 text-slate-500"
          >
            <span className="uppercase tracking-[0.14em]">Điểm</span>
            <Input
              id={pointsId}
              type="number"
              value={question.points || 1}
              onChange={(e) => onChange({ points: Number(e.target.value) })}
              min="0"
              max="100"
              className="h-7 w-14 border-0 border-b border-slate-300 bg-transparent px-1 text-center text-sm focus:border-brand-600 focus:outline-none focus:ring-0"
            />
          </label>
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label="Xóa câu hỏi"
              className="group inline-flex items-center gap-1.5 border-b border-rose-600 pb-0.5 text-[13px] font-medium text-rose-700 transition hover:border-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" /> Xoá
            </button>
          )}
        </div>
      </header>

      {/* Body */}
      <div className="space-y-4 p-4">
        {/* Prompt — full width */}
        <div className="space-y-1.5">
          <label
            htmlFor={promptId}
            className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500"
          >
            Câu hỏi <span className="text-rose-500">*</span>
          </label>
          <Textarea
            id={promptId}
            value={question.prompt}
            onChange={(e) => onChange({ prompt: e.target.value })}
            placeholder="Nhập câu hỏi..."
            rows={2}
            className="text-[15px] leading-relaxed"
            style={{ fontFamily: 'var(--font-serif)' }}
          />
        </div>

        {/* Type-specific fields */}
        {children}

        {/* Advanced: 2-col grid (col 1 = explanation, col 2 = media + theme) */}
        <div className="grid gap-6 border-t border-dashed border-[var(--color-border)] pt-4 sm:grid-cols-2">
          {/* Col 1: Giải thích (câu trả lời cho client) */}
          <div className="space-y-1.5">
            <label
              htmlFor={explanationId}
              className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500"
            >
              Giải thích
            </label>
            <Textarea
              id={explanationId}
              value={question.explanation || ''}
              onChange={(e) => onChange({ explanation: e.target.value })}
              placeholder="Hiện cho bệnh nhân sau khi trả lời — giải thích ngắn vì sao đáp án đúng."
              rows={4}
              className="text-sm"
            />
          </div>

          {/* Col 2: Media + Theme */}
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
                Media đính kèm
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
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
                Tông màu
              </div>
              <div className="grid grid-cols-2 gap-2">
                <ColorField
                  id={themePrimaryId}
                  label="Chính"
                  value={question.theme?.primary || '#dc8cdb'}
                  onChange={(v) =>
                    onChange({ theme: { ...(question.theme || {}), primary: v } })
                  }
                />
                <ColorField
                  id={themeAccentId}
                  label="Phụ"
                  value={question.theme?.accent || '#f6bf9f'}
                  onChange={(v) =>
                    onChange({ theme: { ...(question.theme || {}), accent: v } })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function MediaField({ id, label, icon, value, onChange }) {
  return (
    <div className="space-y-1">
      <label
        htmlFor={id}
        className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.14em] text-slate-500"
      >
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

function ColorField({ id, label, value, onChange }) {
  return (
    <div className="space-y-1">
      <label
        htmlFor={id}
        className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-500"
      >
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-transparent p-0.5"
        />
        <span className="font-mono text-[11px] text-slate-500">{value}</span>
      </div>
    </div>
  )
}

export function OptionList({ options, correctId, onChange, allowMultiple = false }) {
  return (
    <div className="space-y-1.5">
      <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
        Đáp án {allowMultiple ? '— tick nhiều đáp án đúng' : '— chọn 1 đáp án đúng'}
      </div>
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
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold transition',
                isCorrect
                  ? 'border-brand-500 bg-brand-500 text-white'
                  : 'border-slate-300 text-slate-400 hover:border-brand-400 hover:text-brand-600',
              )}
              aria-label={isCorrect ? 'Bỏ chọn đáp án đúng' : 'Đặt làm đáp án đúng'}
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
              placeholder={`Đáp án ${String.fromCharCode(65 + i)}…`}
              className="h-9 flex-1 text-sm"
            />
            {options.length > 2 && (
              <button
                type="button"
                onClick={() => onChange({ options: options.filter((_, j) => j !== i) })}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                aria-label="Xóa đáp án"
              >
                ×
              </button>
            )}
          </div>
        )
      })}
      {options.length < 8 && (
        <button
          type="button"
          onClick={() =>
            onChange({
              options: [
                ...options,
                { id: `${options[0]?.id || 'q'}-o${options.length + 1}-${Date.now()}`, text: '' },
              ],
            })
          }
          className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[12px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
        >
          + Thêm đáp án
        </button>
      )}
    </div>
  )
}
