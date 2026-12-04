/**
 * @file PresetField — ô chọn nhanh có sẵn lựa chọn tùy chỉnh.
 *
 * ## Vì sao cần
 *
 * Bác sĩ soạn chương trình muốn điền nhanh nội dung đã trích sẵn từ sách
 * nguồn, nhưng **luôn** phải sửa tự do được — sách gốc chỉ là điểm xuất
 * phát, không phải ràng buộc.
 *
 * Vì vậy field gồm 2 phần:
 *  1. `<select>` native — chọn preset hoặc "Khác — nhập tùy chỉnh",
 *  2. `<input>` — hiện khi giá trị hiện tại không khớp preset nào, hoặc khi
 *     người dùng chọn "Khác".
 *
 * Dùng `<select>` native (không custom listbox) để hỗ trợ keyboard và
 * screen reader mà không phải tự viết ARIA.
 */
import { useState } from 'react'

import { Input } from '@/components/ui'

/** Giá trị option đặc biệt — nghĩa là "người dùng muốn tự nhập". */
export const CUSTOM_PRESET_VALUE = '__custom__'

/**
 * Ô chọn preset kèm đường nhập tùy chỉnh.
 *
 * @param {object} props
 * @param {string} props.id - id của `<select>` (dùng cho `<label htmlFor>`).
 * @param {string} props.value - giá trị hiện tại.
 * @param {function} props.onChange - (nextValue: string) => void.
 * @param {(string|{value: string, label: string}|[string, string])[]} props.options
 * @param {number} [props.maxLength] - giới hạn ký tự cho ô nhập tùy chỉnh.
 * @param {boolean} [props.allowCustom=true] - cho phép nhập tùy chỉnh.
 * @param {string} [props.placeholder] - nhãn option rỗng.
 */
export function PresetField({
  id,
  value,
  onChange,
  options,
  maxLength,
  allowCustom = true,
  placeholder = 'Chưa chọn',
}) {
  const [custom, setCustom] = useState(false)
  const items = (options || []).map((option) => {
    if (typeof option === 'string') return [option, option]
    if (Array.isArray(option)) return [option[0], option[1]]
    return [option?.value ?? '', option?.label ?? option?.value ?? '']
  })
  const isCustom = allowCustom && (custom || (!!value && !items.some(([key]) => key === value)))
  return (
    <div className="space-y-2">
      <select
        id={id}
        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
        value={isCustom ? CUSTOM_PRESET_VALUE : value}
        onChange={(event) => {
          const next = event.target.value
          setCustom(next === CUSTOM_PRESET_VALUE)
          if (next !== CUSTOM_PRESET_VALUE) onChange(next)
        }}
      >
        {allowCustom && <option value="">{placeholder}</option>}
        {items.map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
        {allowCustom && (
          <option value={CUSTOM_PRESET_VALUE}>Khác — nhập tùy chỉnh</option>
        )}
      </select>
      {isCustom && (
        <Input
          aria-label="Giá trị tùy chỉnh"
          maxLength={maxLength}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </div>
  )
}
