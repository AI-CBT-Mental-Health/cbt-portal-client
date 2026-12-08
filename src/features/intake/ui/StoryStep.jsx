import { INTAKE_TEXT_MAX } from '../domain/intakeFlow'

import { StepHeading } from './StepHeading'

import { Textarea } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const SLEEP = [
  { value: 'good', label: 'Tốt', desc: '7-9 giờ mỗi đêm' },
  { value: 'fair', label: 'Trung bình', desc: '5-7 giờ, hoặc không đều' },
  { value: 'poor', label: 'Kém', desc: 'Dưới 5 giờ, hoặc mất ngủ' },
]

const EXERCISE = [
  { value: 'regular', label: 'Thường xuyên', desc: 'Ba lần trở lên mỗi tuần' },
  { value: 'occasional', label: 'Thỉnh thoảng', desc: 'Một đến hai lần mỗi tuần' },
  { value: 'sedentary', label: 'Ít vận động', desc: 'Hầu như không' },
]

const SOCIAL = [
  { value: 'strong', label: 'Mạnh', desc: 'Gia đình và bạn bè luôn sẵn sàng' },
  { value: 'moderate', label: 'Trung bình', desc: 'Có người để chia sẻ, không thường xuyên' },
  { value: 'weak', label: 'Yếu, hoặc rất ít', desc: 'Phần lớn thời gian là một mình' },
]

/** Câu hỏi nguy hiểm tức thì — câu hỏi trực tiếp, không mời nhẹ. */
const SAFETY_OPTIONS = [
  { value: 'no', label: 'Không', desc: 'Mình không nghĩ đến việc làm hại mình' },
  { value: 'yes', label: 'Có', desc: 'Mình đang nghĩ tới việc làm hại mình' },
  { value: 'unsure', label: 'Không chắc', desc: 'Mình không chắc, có lúc lại nghĩ tới' },
]

/** Nhóm tuổi — ảnh hưởng tới cách bài học và chuyên môn được đề xuất. */
const AGE_OPTIONS = [
  { value: 'adolescent', label: 'Vị thành niên', desc: 'Dưới 18 tuổi' },
  { value: 'adult', label: 'Người lớn', desc: 'Từ 18 đến dưới 65 tuổi' },
  { value: 'older', label: 'Cao tuổi', desc: 'Từ 65 tuổi trở lên' },
]

function AnswerSelect({ label, options, value, onChange, optional = false, testId }) {
  return (
    <Select
      value={value || ''}
      onValueChange={(next) => onChange(next === 'unanswered' ? '' : next)}
    >
      <SelectTrigger
        aria-label={label}
        aria-required={!optional}
        data-testid={testId}
        className="h-auto min-h-11 py-3 text-left [&>span]:line-clamp-none"
      >
        <SelectValue placeholder="Chọn câu trả lời" />
      </SelectTrigger>
      <SelectContent>
        {optional && <SelectItem value="unanswered">Không trả lời</SelectItem>}
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            textValue={`${option.label} — ${option.desc}`}
          >
            <span className="whitespace-normal">
              {option.label} — {option.desc}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function LifestyleGroup({ label, helper, options, value, onChange }) {
  return (
    <div className="space-y-2">
      <div className="px-1">
        <h3 className="text-xl font-bold tracking-[-0.01em] text-slate-900">{label}</h3>
        <p className="text-sm text-slate-600">{helper}</p>
      </div>
      <AnswerSelect label={label} options={options} value={value} onChange={onChange} optional />
    </div>
  )
}

/**
 * Step 2: câu chuyện tự do, câu hỏi an toàn, nhóm tuổi và nhịp sống.
 *
 * Câu chuyện KHÔNG chỉ tham vấn viên được đọc: nó được gửi tới nhà cung cấp
 * AI để tạo bản nháp 5P, và chuyên gia có thẩm quyền sẽ xem lại.
 */
export function StoryStep({
  intakeText,
  lifestyle,
  onIntakeTextChange,
  onLifestyleChange,
  safetyAnswer,
  ageGroup,
  onSafetyAnswerChange,
  onAgeGroupChange,
}) {
  const charCount = intakeText.trim().length
  const set = (key) => (value) => onLifestyleChange({ ...lifestyle, [key]: value })

  return (
    <div className="space-y-8">
      <StepHeading
        title="Bạn đang mang điều gì nặng nhất?"
        description="Viết như đang kể cho một người bạn. Không cần văn vẻ, chỉ cần thật. Nội dung này được gửi tới nhà cung cấp AI để tạo bản nháp 5P, và chuyên gia có thẩm quyền sẽ xem lại trước khi gặp bạn."
      />

      <div>
        <label
          htmlFor="intake-description"
          className="mb-2 block px-1 text-sm font-semibold text-slate-700"
        >
          Mô tả tự do <span className="text-rose-600">*</span>
        </label>
        <Textarea
          id="intake-description"
          value={intakeText}
          onChange={(e) => onIntakeTextChange(e.target.value)}
          placeholder="Mình cảm thấy..."
          rows={6}
          maxLength={INTAKE_TEXT_MAX}
          aria-required="true"
          aria-describedby="intake-description-help"
          className="cbt-surface w-full resize-y px-5 py-4 text-[17px] leading-relaxed text-slate-900 placeholder:text-slate-400"
        />
        <div
          id="intake-description-help"
          className="mt-2 flex items-baseline justify-between px-1 text-sm text-slate-600"
        >
          <span>Càng cụ thể càng tốt: thời gian, tình huống, cảm xúc.</span>
          <span className="tabular-nums">
            {charCount}/{INTAKE_TEXT_MAX} ký tự
          </span>
        </div>
      </div>

      <section className="space-y-2">
        <div className="px-1">
          <h3 className="text-xl font-bold tracking-[-0.01em] text-slate-900">
            Ngay lúc này, bạn có đang ở trong nguy hiểm tức thì không?{' '}
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
          </h3>
          <p className="text-sm text-slate-600">
            Chúng tôi hỏi để biết bạn có cần hỗ trợ khẩn cấp ngay. Trả lời "Có" không ngăn bạn tiếp
            tục nhận chăm sóc.
          </p>
        </div>
        <AnswerSelect
          label="An toàn tức thì"
          testId="safety-options"
          options={SAFETY_OPTIONS}
          value={safetyAnswer}
          onChange={onSafetyAnswerChange}
        />
      </section>

      <section className="space-y-2">
        <div className="px-1">
          <h3 className="text-xl font-bold tracking-[-0.01em] text-slate-900">
            Bạn thuộc nhóm tuổi nào?{' '}
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
          </h3>
          <p className="text-sm text-slate-600">
            Điều này giúp chọn chuyên môn và cách hỗ trợ phù hợp hơn.
          </p>
        </div>
        <AnswerSelect
          label="Nhóm tuổi"
          testId="age-options"
          options={AGE_OPTIONS}
          value={ageGroup}
          onChange={onAgeGroupChange}
        />
      </section>

      <div className="space-y-8">
        <LifestyleGroup
          label="Giấc ngủ"
          helper="Đêm qua bạn ngủ được mấy giờ?"
          options={SLEEP}
          value={lifestyle.sleep}
          onChange={set('sleep')}
        />
        <LifestyleGroup
          label="Vận động thể chất"
          helper="Một tuần bạn vận động bao nhiêu lần?"
          options={EXERCISE}
          value={lifestyle.exercise}
          onChange={set('exercise')}
        />
        <LifestyleGroup
          label="Hỗ trợ xã hội"
          helper="Khi cần kể ai đó nghe, bạn sẽ gọi ai?"
          options={SOCIAL}
          value={lifestyle.socialSupport}
          onChange={set('socialSupport')}
        />
      </div>
    </div>
  )
}
