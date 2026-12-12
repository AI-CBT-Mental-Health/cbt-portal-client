import {
  parseCurrencyInput,
  sanitizeLegacyList,
  sanitizeLegacyText,
} from './therapistProfile.utils'

import {
  Input,
  Label,
  MultiSelect,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
} from '@/components/ui'
import { cn } from '@/lib/utils'

const LANGUAGE_OPTIONS = [
  { value: 'Tiếng Việt', label: 'Tiếng Việt' },
  { value: 'English', label: 'Tiếng Anh (English)' },
  { value: 'Tiếng Pháp', label: 'Tiếng Pháp' },
  { value: 'Tiếng Trung', label: 'Tiếng Trung' },
  { value: 'Tiếng Nhật', label: 'Tiếng Nhật' },
  { value: 'Tiếng Hàn', label: 'Tiếng Hàn' },
  { value: 'Tiếng Tây Ban Nha', label: 'Tiếng Tây Ban Nha' },
  { value: 'Tiếng Đức', label: 'Tiếng Đức' },
  { value: 'Tiếng Nga', label: 'Tiếng Nga' },
  { value: 'Tiếng Ý', label: 'Tiếng Ý' },
  { value: 'Tiếng Bồ Đào Nha', label: 'Tiếng Bồ Đào Nha' },
]

const SESSION_FORMAT_OPTIONS = [
  { value: 'Trực tuyến', label: 'Trực tuyến' },
  { value: 'Tại phòng khám', label: 'Tại phòng khám' },
  { value: 'video', label: 'Video' },
  { value: 'chat', label: 'Chat' },
  { value: 'audio', label: 'Điện thoại' },
]

const TITLE_OPTIONS = [
  'Chuyên gia CBT',
  'Chuyên viên tâm lý',
  'Chuyên gia tâm lý lâm sàng',
  'Thạc sĩ Tâm lý học',
  'Tiến sĩ Tâm lý học',
  'Tiến sĩ Tâm lý học lâm sàng',
  'Bác sĩ tâm thần',
  'Thạc sĩ Công tác xã hội',
  'Thạc sĩ Giáo dục đặc biệt',
].map((title) => ({ value: title, label: title }))

const RESPONSE_TIME_OPTIONS = [1, 2, 4, 6, 8, 12, 24, 48].map((hours) => ({
  value: `Trong ${hours} giờ`,
  label: `Trong ${hours} giờ`,
}))

const SPECIALTY_OPTIONS = [
  'Trầm cảm',
  'Lo âu',
  'Stress',
  'PTSD',
  'Mất ngủ',
  'Khủng hoảng',
  'Tuổi teen',
  'Sau sinh',
  'Gia đình',
  'Hỗ trợ gia đình',
  'Căng thẳng',
  'Căng thẳng công việc',
  'Cộng đồng',
  'Nghiện chất kích thích',
  'CBT',
].map((specialty) => ({ value: specialty, label: specialty }))

/**
 * Phương pháp trị liệu.
 *
 * Mỗi dòng là MỘT phương pháp duy nhất — trước đây danh sách có cả `Mindfulness`
 * và `mindfulness`, khiến popover hiện 2 dòng trùng nghĩa và DB lưu 2 giá trị
 * khác hoa/thường. `MultiSelect` cũng tự gộp trùng theo `canonicalOptions()`.
 * Nhãn giữ dạng viết tắt quốc tế vì đó là cách chuyên môn gọi tên.
 */
const MODALITY_OPTIONS = [
  { value: 'CBT', label: 'CBT — Liệu pháp nhận thức hành vi' },
  { value: 'ACT', label: 'ACT — Liệu pháp chấp nhận & cam kết' },
  { value: 'CBT-I', label: 'CBT-I — CBT cho mất ngủ' },
  { value: 'bCBT', label: 'bCBT — CBT ngắn gọn' },
  { value: 'BA', label: 'BA — Kích hoạt hành vi' },
  { value: 'DBT', label: 'DBT — Liệu pháp biện chứng hành vi' },
  { value: 'EMDR', label: 'EMDR — Giải mẫn cảm chuyển động mắt' },
  { value: 'Mindfulness', label: 'Mindfulness — Chánh niệm' },
  { value: 'Exposure', label: 'Exposure — Tiếp xúc có kiểm soát' },
  { value: 'PMR', label: 'PMR — Thư giãn cơ tiến triển' },
  { value: 'Imagery', label: 'Imagery — Tái tạo hình ảnh' },
  { value: 'Schema Therapy', label: 'Schema Therapy — Trị liệu lược đồ' },
  { value: 'Person-centered', label: 'Person-centered — Lấy thân chủ làm trung tâm' },
  { value: 'Systemic Therapy', label: 'Systemic Therapy — Trị liệu hệ thống' },
  { value: 'Behavioral Intervention', label: 'Behavioral Intervention — Can thiệp hành vi' },
  { value: 'Gottman Method', label: 'Gottman Method — Trị liệu cặp đôi Gottman' },
]

const SEVERITY_OPTIONS = [
  { value: 'minimal', label: 'Nhẹ tối thiểu' },
  { value: 'mild', label: 'Nhẹ' },
  { value: 'moderate', label: 'Trung bình' },
  { value: 'moderately-severe', label: 'Trung bình - nặng' },
  { value: 'severe', label: 'Nặng' },
]

function toList(value) {
  return sanitizeLegacyList(value)
}

function includeCurrentOptions(options, values) {
  const knownValues = new Set(options.map((option) => option.value))
  return [
    ...options,
    ...values.filter((value) => !knownValues.has(value)).map((value) => ({ value, label: value })),
  ]
}

function formatCurrencyInput(value) {
  if (value === '' || value == null) return ''
  const amount = parseCurrencyInput(value)
  return amount ? amount.toLocaleString('vi-VN') : ''
}

export function OverviewProfileFields({ counselor, draft, onChange }) {
  const value = (field) => {
    const currentValue = draft?.[field] ?? counselor[field] ?? ''
    return [
      'responseTime',
      'title',
      'fullName',
      'email',
      'phone',
      'location',
      'approach',
      'bio',
    ].includes(field)
      ? sanitizeLegacyText(currentValue)
      : currentValue
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {[
        ['fullName', 'Họ tên', 'text'],
        ['email', 'Email', 'email'],
        ['phone', 'Điện thoại', 'tel'],
        ['location', 'Nơi công tác', 'text'],
      ].map(([field, label, type]) => (
        <FieldShell key={field} id={`therapist-${field}`} label={label}>
          <Input
            id={`therapist-${field}`}
            type={type}
            value={value(field)}
            onChange={(event) => onChange(field, event.target.value)}
          />
        </FieldShell>
      ))}
      <FieldShell
        id="therapist-nickname"
        label="Biệt danh (hiển thị trong hộp chat)"
        className="md:col-span-2"
      >
        <Input
          id="therapist-nickname"
          maxLength={100}
          placeholder="Ví dụ: Cô Linh"
          value={value('nickname')}
          onChange={(event) => onChange('nickname', event.target.value)}
        />
        <p className="text-xs text-slate-500">
          Tên pháp lý của bạn không bao giờ hiển thị trong hộp chat — bệnh nhân chỉ thấy
          biệt danh này.
        </p>
      </FieldShell>
      <FieldShell id="therapist-title" label="Chức danh">
        <Select
          value={value('title') || undefined}
          onValueChange={(next) => onChange('title', next)}
        >
          <SelectTrigger id="therapist-title" aria-labelledby="therapist-title-label">
            <SelectValue placeholder="Chọn chức danh" />
          </SelectTrigger>
          <SelectContent>
            {includeCurrentOptions(TITLE_OPTIONS, [value('title')].filter(Boolean)).map(
              (option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>
      </FieldShell>
      <FieldShell id="therapist-languages" label="Ngôn ngữ">
        <MultiSelect
          id="therapist-languages"
          ariaLabelledBy="therapist-languages-label"
          options={includeCurrentOptions(LANGUAGE_OPTIONS, toList(value('languages')))}
          value={toList(value('languages'))}
          onChange={(next) => onChange('languages', next)}
          placeholder="Chọn ngôn ngữ"
        />
      </FieldShell>
      <FieldShell id="therapist-price" label="Phí mỗi buổi">
        <div className="relative">
          <Input
            id="therapist-price"
            inputMode="numeric"
            value={formatCurrencyInput(value('pricePerSession'))}
            onChange={(event) =>
              onChange('pricePerSession', formatCurrencyInput(event.target.value))
            }
            onBlur={() => onChange('pricePerSession', parseCurrencyInput(value('pricePerSession')))}
            aria-label="Phí mỗi buổi"
            className="pr-9"
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-500">
            ₫
          </span>
        </div>
      </FieldShell>
      <FieldShell id="therapist-response-time" label="Thời gian phản hồi">
        <Select
          value={value('responseTime') || undefined}
          onValueChange={(next) => onChange('responseTime', next)}
        >
          <SelectTrigger
            id="therapist-response-time"
            aria-labelledby="therapist-response-time-label"
          >
            <SelectValue placeholder="Chọn thời gian phản hồi" />
          </SelectTrigger>
          <SelectContent>
            {includeCurrentOptions(
              RESPONSE_TIME_OPTIONS,
              [value('responseTime')].filter(Boolean),
            ).map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FieldShell>
      <FieldShell id="therapist-session-formats" label="Hình thức buổi">
        <MultiSelect
          id="therapist-session-formats"
          ariaLabelledBy="therapist-session-formats-label"
          options={includeCurrentOptions(SESSION_FORMAT_OPTIONS, toList(value('sessionFormats')))}
          value={toList(value('sessionFormats'))}
          onChange={(next) => onChange('sessionFormats', next)}
          placeholder="Chọn hình thức buổi"
        />
      </FieldShell>
      <FieldShell id="therapist-approach" label="Cách tiếp cận" className="md:col-span-2">
        <Textarea
          id="therapist-approach"
          rows={2}
          value={value('approach')}
          onChange={(event) => onChange('approach', event.target.value)}
        />
      </FieldShell>
      <FieldShell id="therapist-bio" label="Giới thiệu" className="md:col-span-2">
        <Textarea
          id="therapist-bio"
          rows={4}
          value={value('bio')}
          onChange={(event) => onChange('bio', event.target.value)}
        />
      </FieldShell>
    </div>
  )
}

/**
 * Label + control. `labelId` lets Radix Select / MultiSelect triggers keep
 * their `aria-labelledby` wiring.
 */
function FieldShell({ id, label, className, children }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label id={`${id}-label`} htmlFor={id} className="text-[13px] font-medium text-slate-600">
        {label}
      </Label>
      {children}
    </div>
  )
}

export function ModalitiesProfileFields({ counselor, draft, onChange }) {
  const specialties = toList(draft?.specialty ?? counselor.specialty)
  const modalities = toList(
    draft?.treatmentModalities ?? counselor.treatmentModalities ?? counselor.modalities,
  )
  const currentSeverity = draft?.maxSeverity ?? counselor.maxSeverity

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FieldShell id="therapist-specialties" label="Chuyên khoa">
        <MultiSelect
          id="therapist-specialties"
          ariaLabelledBy="therapist-specialties-label"
          options={includeCurrentOptions(SPECIALTY_OPTIONS, specialties)}
          value={specialties}
          onChange={(next) => onChange('specialty', next)}
          placeholder="Chọn chuyên khoa"
        />
      </FieldShell>
      <FieldShell id="therapist-modalities" label="Phương pháp đã đào tạo">
        <MultiSelect
          id="therapist-modalities"
          ariaLabelledBy="therapist-modalities-label"
          options={includeCurrentOptions(MODALITY_OPTIONS, modalities)}
          value={modalities}
          onChange={(next) => onChange('treatmentModalities', next)}
          placeholder="Chọn phương pháp"
        />
      </FieldShell>
      <FieldShell id="therapist-max-severity" label="Mức độ ca tối đa">
        <Select
          value={currentSeverity || ''}
          onValueChange={(next) => onChange('maxSeverity', next)}
        >
          <SelectTrigger id="therapist-max-severity" aria-labelledby="therapist-max-severity-label">
            <SelectValue placeholder="Chưa khai báo" />
          </SelectTrigger>
          <SelectContent>
            {includeCurrentOptions(SEVERITY_OPTIONS, [currentSeverity].filter(Boolean)).map(
              (option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>
      </FieldShell>
      <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/[0.035] px-4 py-3 md:mt-6">
        <Label htmlFor="therapist-crisis-competent" className="text-sm text-slate-700">
          Được đào tạo xử lý khủng hoảng
        </Label>
        <Switch
          id="therapist-crisis-competent"
          checked={draft?.crisisCompetent ?? counselor.crisisCompetent ?? false}
          onCheckedChange={(checked) => onChange('crisisCompetent', checked)}
        />
      </div>
    </div>
  )
}
