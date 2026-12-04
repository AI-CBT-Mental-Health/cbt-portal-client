import { Input, Textarea } from '@/components/ui'

/**
 * @file Form worksheet có cấu trúc — render theo snapshot của bài giao.
 *
 * Bệnh nhân điền từng ô theo schema mà tham vấn viên đã giao (ảnh chụp
 * worksheet lúc giao). Form chỉ render — việc kiểm tra bắt buộc / khoảng số
 * thuộc về BE (`validateWorksheetRows`), nguồn sự thật duy nhất.
 *
 * @param {object} props
 * @param {import('../domain/worksheetAssignment').WorksheetSnapshot} props.snapshot
 * @param {Record<string, string>} props.answers
 * @param {(fieldId: string, value: string) => void} props.onChange
 * @param {boolean} [props.readOnly]
 */
export function WorksheetForm({ snapshot, answers, onChange, readOnly = false }) {
  if (!snapshot?.fields?.length) return null
  return (
    <div className="space-y-5">
      {snapshot.fields.map((field) => (
        <Field
          key={field.id}
          field={field}
          value={answers?.[field.id] ?? ''}
          onChange={(value) => onChange(field.id, value)}
          readOnly={readOnly}
        />
      ))}
    </div>
  )
}

function Field({ field, value, onChange, readOnly }) {
  const id = `worksheet-field-${field.id}`
  const hint = [
    field.min != null || field.max != null
      ? `Khoảng ${field.min ?? '−∞'} – ${field.max ?? '∞'}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ')

  /**
   * Đã nộp — hiển thị dạng chữ để bệnh nhân đọc lại câu trả lời của mình.
   */
  if (readOnly) {
    return (
      <div className="space-y-1.5">
        <p className="block text-sm font-medium text-slate-800">
          {field.label}
          {field.required && (
            <span className="ml-1 text-xs font-normal text-amber-700">(bắt buộc)</span>
          )}
        </p>
        <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
          {value || '— Không có nội dung —'}
        </p>
        {hint && <p className="text-xs text-slate-500">{hint}</p>}
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      {/**
       * Nhãn và dấu hiệu "bắt buộc" tách khỏi nhau: `<label>` giữ đúng tên ô
       * để hỗ trợ truy cập (screen reader đọc tên ô), còn dấu hiệu là chú thích
       * trực quan cho người dùng.
       */}
      <div className="flex flex-wrap items-baseline gap-x-2">
        <label htmlFor={id} className="block text-sm font-medium text-slate-800">
          {field.label}
        </label>
        {field.required && (
          <span className="text-xs font-medium text-amber-700">(bắt buộc)</span>
        )}
      </div>
      {field.type === 'textarea' ? (
        <Textarea
          id={id}
          value={value}
          required={field.required === true}
          maxLength={20000}
          placeholder={field.placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-24"
        />
      ) : field.type === 'select' || field.type === 'radio' ? (
        <select
          id={id}
          value={value}
          required={field.required === true}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
        >
          <option value="">— Chọn —</option>
          {(field.options || []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <Input
          id={id}
          type={field.type === 'number' ? 'number' : 'text'}
          value={value}
          required={field.required === true}
          min={field.min}
          max={field.max}
          maxLength={field.type === 'number' ? undefined : 20000}
          placeholder={field.placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  )
}
