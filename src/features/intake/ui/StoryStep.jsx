import { OptionList } from './OptionList'
import { StepHeading } from './StepHeading'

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

function LifestyleGroup({ label, helper, options, value, onChange }) {
  return (
    <div className="space-y-2">
      <div className="px-1">
        <h3 className="text-xl font-bold tracking-[-0.01em] text-slate-900">{label}</h3>
        <p className="text-sm text-slate-600">{helper}</p>
      </div>
      <OptionList
        label={label}
        options={options}
        isSelected={(o) => value === o.value}
        // Tapping the chosen row again clears it: lifestyle answers are optional.
        onSelect={(o) => onChange(value === o.value ? '' : o.value)}
      />
    </div>
  )
}

/** Step 3: the free-text story plus three optional lifestyle answers. */
export function StoryStep({ intakeText, lifestyle, onIntakeTextChange, onLifestyleChange }) {
  const charCount = intakeText.trim().length
  const set = (key) => (value) => onLifestyleChange({ ...lifestyle, [key]: value })

  return (
    <div className="space-y-8">
      <StepHeading
        title="Bạn đang mang điều gì nặng nhất?"
        description="Viết như đang kể cho một người bạn. Không cần văn vẻ, chỉ cần thật. Chỉ tham vấn viên bạn chọn mới đọc được."
      />

      <div>
        <label
          htmlFor="intake-description"
          className="mb-2 block px-1 text-sm font-semibold text-slate-700"
        >
          Mô tả tự do
        </label>
        <textarea
          id="intake-description"
          value={intakeText}
          onChange={(e) => onIntakeTextChange(e.target.value)}
          placeholder="Mình cảm thấy..."
          rows={6}
          className="cbt-surface w-full resize-none px-5 py-4 text-[17px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-600"
        />
        <div className="mt-2 flex items-baseline justify-between px-1 text-sm text-slate-600">
          <span>Càng cụ thể càng tốt: thời gian, tình huống, cảm xúc.</span>
          <span className="tabular-nums">{charCount} ký tự</span>
        </div>
      </div>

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
