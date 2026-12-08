import { StepHeading } from './StepHeading'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const MOTIVATION = [
  { value: 0, label: 'Đang phân vân', desc: 'Mình chưa chắc có nên thay đổi' },
  { value: 33, label: 'Có chút', desc: 'Mình muốn thử xem sao' },
  { value: 66, label: 'Khá quyết tâm', desc: 'Mình sẵn sàng nỗ lực' },
  { value: 100, label: 'Rất cao', desc: 'Mình cam kết thay đổi ngay' },
]

const TIME = [
  { value: 'weekly', label: 'Hằng tuần', desc: 'Bốn mươi lăm đến năm mươi phút mỗi buổi' },
  {
    value: 'biweekly',
    label: 'Hai tuần một lần',
    desc: 'Phù hợp ngân sách hoặc thời gian hạn chế',
  },
  { value: 'flexible', label: 'Linh hoạt', desc: 'Mình sắp xếp được theo lịch tham vấn viên' },
]

const SOCIAL_SUPPORT = [
  { value: 0, label: 'Một mình', desc: 'Không có ai để chia sẻ lúc này' },
  { value: 33, label: 'Vài người', desc: 'Có bạn bè hoặc người thân ở xa' },
  { value: 66, label: 'Gia đình, hoặc bạn thân', desc: 'Luôn sẵn sàng lắng nghe' },
  { value: 100, label: 'Vững vàng', desc: 'Có một hệ thống hỗ trợ tốt' },
]

function Question({ question, options, value, onChange, required = false }) {
  return (
    <div className="space-y-2">
      <h3 className="px-1 text-xl font-bold leading-snug tracking-[-0.01em] text-slate-900">
        {question}
        {required && (
          <span className="text-rose-600" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </h3>
      <Select
        value={value == null ? '' : String(value)}
        onValueChange={(next) => {
          const selected = options.find((option) => String(option.value) === next)
          if (selected) onChange(selected.value)
        }}
      >
        <SelectTrigger
          aria-label={question}
          aria-required={required}
          className="h-auto min-h-11 py-3 text-left [&>span]:line-clamp-none"
        >
          <SelectValue placeholder="Chọn câu trả lời" />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={String(option.value)}>
              <span className="whitespace-normal">
                {option.label} — {option.desc}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** Step 5: three closing questions about readiness. */
export function SuitabilityStep({ suitability, onChange }) {
  const set = (key) => (value) => onChange({ ...suitability, [key]: value })

  return (
    <div className="space-y-8">
      <StepHeading
        title="Ba câu cuối, trung thực là đủ"
        description="Không có đáp án đúng. Chọn mức gần nhất với bạn, tham vấn viên sẽ điều chỉnh theo điều kiện thật của bạn."
      />

      <Question
        question="Bạn có thực sự muốn thay đổi tình trạng hiện tại?"
        required
        options={MOTIVATION}
        value={suitability.motivation}
        onChange={set('motivation')}
      />
      <Question
        question="Bạn có thể dành bao nhiêu thời gian mỗi tuần?"
        required
        options={TIME}
        value={suitability.timeCommitment}
        onChange={set('timeCommitment')}
      />
      <Question
        question="Gia đình hoặc bạn bè có hỗ trợ bạn lúc này không?"
        options={SOCIAL_SUPPORT}
        value={suitability.socialSupport}
        onChange={set('socialSupport')}
      />

      <p className="px-1 text-[15px] leading-relaxed text-slate-600">
        Khi bạn sẵn sàng, hệ thống sẽ gợi ý ba đến năm tham vấn viên phù hợp nhất dựa trên câu
        chuyện, mục tiêu và nhịp sống của bạn. Bạn luôn có thể quay lại điều chỉnh.
      </p>
    </div>
  )
}
