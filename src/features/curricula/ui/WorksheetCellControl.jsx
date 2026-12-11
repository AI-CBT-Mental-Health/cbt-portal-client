import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components/ui'

/**
 * @file Ô nhập bên trong bảng worksheet.
 *
 * Tách khỏi `WorksheetForm` để bảng (giữ vùng chọn, kéo giãn, kéo-thả) chỉ lo
 * tương tác lưới, còn ô nhập giữ đúng một chỗ định nghĩa. Mọi ô đều đọc như
 * tờ bài tập in trên giấy: không viền, nền trong suốt, chữ nằm trong ô.
 */

/** Ô nhập nằm **bên trong** ô của bảng — không nhãn phía trên, không gợi ý lặp. */
export const CELL_CONTROL_CLASS =
  'min-h-10 w-full rounded-none border-0 bg-transparent px-2 py-1.5 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600'
export const CELL_TEXTAREA_CLASS = `${CELL_CONTROL_CLASS} min-h-16 resize-y`

/**
 * Ô gõ nội dung của bài tập — kiểu "bấm vào ô và gõ" của Excel.
 *
 * Dùng `textarea` tự giãn để câu hỏi dài của giáo trình xuống dòng được mà
 * không cắt chữ, và để nội dung nhiều dòng vẫn đọc đúng. Không viền, nền
 * trong suốt: ô trông như một ô của tờ giấy, không như một form field.
 *
 * `active` chỉ để cha biết ô nào đang chọn (viền đậm hơn); `style` là định
 * dạng của chính ô (đậm, cỡ chữ, màu nền…).
 */
export function CellContentEditor({
  value,
  ariaLabel,
  active,
  onFocus,
  onChange,
  onPointerDown,
  onPointerEnter,
  style,
  dimmed = false,
}) {
  return (
    <textarea
      aria-label={ariaLabel}
      value={value ?? ''}
      rows={1}
      maxLength={500}
      placeholder="Nhập nội dung…"
      onFocus={onFocus}
      onPointerDown={onPointerDown}
      onPointerEnter={onPointerEnter}
      onChange={(event) => onChange(event.target.value)}
      className={[
        'block w-full resize-y border-0 bg-transparent px-2 py-1.5 text-sm leading-snug shadow-none',
        'placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset',
        active ? 'ring-2 ring-inset ring-brand-600' : 'focus-visible:ring-brand-600',
        dimmed ? 'text-slate-500' : '',
      ].join(' ')}
      style={{ minHeight: '2.5rem', ...style }}
    />
  )
}

/** Ô nhập gọn bên trong một ô của bảng (chế độ làm bài / xem lại bài nộp). */
export function CellInput({ field, id, value, onChange, readOnly }) {
  if (readOnly) {
    return (
      <span
        className="block min-h-10 whitespace-pre-wrap break-words px-2 py-1.5 text-sm text-slate-700"
        aria-label={field.label}
      >
        {value === '' || value == null ? <span className="text-slate-400">—</span> : value}
      </span>
    )
  }
  if (field.type === 'select' || field.type === 'radio') {
    return (
      <Select value={value} onValueChange={(next) => onChange(field.id, next)}>
        <SelectTrigger
          id={id}
          aria-label={field.label}
          aria-required={field.required === true}
          className={`${CELL_CONTROL_CLASS} border-0 px-2`}
        >
          <SelectValue placeholder="— Chọn —" />
        </SelectTrigger>
        <SelectContent>
          {(field.options || []).map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }
  if (field.type === 'textarea') {
    return (
      <Textarea
        id={id}
        aria-label={field.label}
        aria-required={field.required === true}
        value={value}
        maxLength={20000}
        placeholder={field.placeholder}
        onChange={(event) => onChange(field.id, event.target.value)}
        className={CELL_TEXTAREA_CLASS}
      />
    )
  }
  return (
    <Input
      id={id}
      type={field.type === 'number' ? 'number' : 'text'}
      aria-label={field.label}
      aria-required={field.required === true}
      value={value}
      min={field.min}
      max={field.max}
      maxLength={field.type === 'number' ? undefined : 20000}
      placeholder={field.placeholder}
      onChange={(event) => onChange(field.id, event.target.value)}
      className={CELL_CONTROL_CLASS}
    />
  )
}
