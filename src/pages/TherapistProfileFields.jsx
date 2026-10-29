import {
  parseCurrencyInput,
  sanitizeLegacyList,
  sanitizeLegacyText,
} from './therapistProfile.utils'

import {
  Input,
  MultiSelect,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'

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

const MODALITY_OPTIONS = [
  'CBT',
  'ACT',
  'CBT-I',
  'bCBT',
  'BA',
  'DBT',
  'EMDR',
  'Mindfulness',
  'mindfulness',
  'exposure',
  'PMR',
  'imagery',
  'Schema Therapy',
  'Person-centered',
  'Systemic Therapy',
  'Behavioral Intervention',
  'Gottman Method',
].map((modality) => ({ value: modality, label: modality }))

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
        <label key={field} className="text-sm text-slate-600">
          {label}
          <Input
            type={type}
            value={value(field)}
            onChange={(event) => onChange(field, event.target.value)}
          />
        </label>
      ))}
      <div className="text-sm text-slate-600">
        <label id="therapist-title-label" htmlFor="therapist-title" className="mb-1 block">
          Chức danh
        </label>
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
      </div>
      <div className="text-sm text-slate-600">
        <label id="therapist-languages-label" htmlFor="therapist-languages" className="mb-1 block">
          Ngôn ngữ
        </label>
        <MultiSelect
          id="therapist-languages"
          ariaLabelledBy="therapist-languages-label"
          options={includeCurrentOptions(LANGUAGE_OPTIONS, toList(value('languages')))}
          value={toList(value('languages'))}
          onChange={(next) => onChange('languages', next)}
          placeholder="Chọn ngôn ngữ"
        />
      </div>
      <div className="text-sm text-slate-600">
        <label htmlFor="therapist-price" className="mb-1 block">
          Phí mỗi buổi
        </label>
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
      </div>
      <div className="text-sm text-slate-600">
        <label
          id="therapist-response-time-label"
          htmlFor="therapist-response-time"
          className="mb-1 block"
        >
          Thời gian phản hồi
        </label>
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
      </div>
      <div className="text-sm text-slate-600">
        <label
          id="therapist-session-formats-label"
          htmlFor="therapist-session-formats"
          className="mb-1 block"
        >
          Hình thức buổi
        </label>
        <MultiSelect
          id="therapist-session-formats"
          ariaLabelledBy="therapist-session-formats-label"
          options={includeCurrentOptions(SESSION_FORMAT_OPTIONS, toList(value('sessionFormats')))}
          value={toList(value('sessionFormats'))}
          onChange={(next) => onChange('sessionFormats', next)}
          placeholder="Chọn hình thức buổi"
        />
      </div>
      <label className="text-sm text-slate-600 md:col-span-2">
        Cách tiếp cận
        <textarea
          rows={2}
          value={value('approach')}
          onChange={(event) => onChange('approach', event.target.value)}
          className="mt-1 block w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]"
        />
      </label>
      <label className="text-sm text-slate-600 md:col-span-2">
        Giới thiệu
        <textarea
          rows={4}
          value={value('bio')}
          onChange={(event) => onChange('bio', event.target.value)}
          className="block w-full border-b border-slate-300 bg-transparent py-2 text-[15px] focus:border-brand-600 focus:outline-none"
        />
      </label>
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
      <div className="text-sm text-slate-600">
        <label
          id="therapist-specialties-label"
          htmlFor="therapist-specialties"
          className="mb-1 block"
        >
          Chuyên khoa
        </label>
        <MultiSelect
          id="therapist-specialties"
          ariaLabelledBy="therapist-specialties-label"
          options={includeCurrentOptions(SPECIALTY_OPTIONS, specialties)}
          value={specialties}
          onChange={(next) => onChange('specialty', next)}
          placeholder="Chọn chuyên khoa"
        />
      </div>
      <div className="text-sm text-slate-600">
        <label
          id="therapist-modalities-label"
          htmlFor="therapist-modalities"
          className="mb-1 block"
        >
          Phương pháp đã đào tạo
        </label>
        <MultiSelect
          id="therapist-modalities"
          ariaLabelledBy="therapist-modalities-label"
          options={includeCurrentOptions(MODALITY_OPTIONS, modalities)}
          value={modalities}
          onChange={(next) => onChange('treatmentModalities', next)}
          placeholder="Chọn phương pháp"
        />
      </div>
      <div className="text-sm text-slate-600">
        <label
          id="therapist-max-severity-label"
          htmlFor="therapist-max-severity"
          className="mb-1 block"
        >
          Mức độ ca tối đa
        </label>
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
      </div>
      <label className="flex items-center gap-2 pt-6 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={draft?.crisisCompetent ?? counselor.crisisCompetent ?? false}
          onChange={(event) => onChange('crisisCompetent', event.target.checked)}
        />
        Được đào tạo xử lý khủng hoảng
      </label>
    </div>
  )
}
