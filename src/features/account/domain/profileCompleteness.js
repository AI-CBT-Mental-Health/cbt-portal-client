/**
 * @file profileCompleteness — mức độ đầy đủ của hồ sơ cá nhân.
 *
 * Chỉ đếm các trường người dùng tự nhập được và có ích cho tham vấn viên.
 * Email không tính vì không sửa được ở trang này.
 */

const FIELDS = [
  { key: 'fullName', label: 'Họ và tên' },
  { key: 'phone', label: 'Số điện thoại' },
  { key: 'age', label: 'Tuổi' },
  { key: 'gender', label: 'Giới tính' },
  { key: 'occupation', label: 'Nghề nghiệp' },
]

const isFilled = (value) => {
  if (value === null || value === undefined) return false
  if (typeof value === 'number') return Number.isFinite(value)
  return String(value).trim() !== ''
}

/**
 * @param {Record<string, unknown> | null | undefined} profile
 * @returns {{ filled: number, total: number, percent: number, missing: string[] }}
 */
export function profileCompleteness(profile) {
  const source = profile ?? {}
  const missing = FIELDS.filter((f) => !isFilled(source[f.key])).map((f) => f.label)
  const total = FIELDS.length
  const filled = total - missing.length
  return { filled, total, percent: Math.round((filled / total) * 100), missing }
}
