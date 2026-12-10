import { INTAKE_TEXT_MAX, NARRATIVE_HINTS } from '../domain/intakeFlow'

import { StepHeading } from './StepHeading'

import { Textarea } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

/** Câu hỏi nguy hiểm tức thì — câu hỏi trực tiếp, không mời nhẹ. */
const SAFETY_OPTIONS = [
  { value: 'no', label: 'Không', desc: 'Mình không nghĩ đến việc làm hại mình' },
  { value: 'yes', label: 'Có', desc: 'Mình đang nghĩ tới việc làm hại mình' },
  { value: 'unsure', label: 'Không chắc', desc: 'Mình không chắc, có lúc lại nghĩ tới' },
]

function SafetySelect({ value, onChange }) {
  return (
    <Select
      value={value || ''}
      onValueChange={(next) => onChange(next === 'unanswered' ? '' : next)}
    >
      <SelectTrigger
        aria-label="An toàn tức thì"
        aria-required="true"
        data-testid="safety-options"
        className="h-auto min-h-11 py-3 text-left [&>span]:line-clamp-none"
      >
        <SelectValue placeholder="Chọn câu trả lời" />
      </SelectTrigger>
      <SelectContent>
        {SAFETY_OPTIONS.map((option) => (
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

/**
 * Step câu chuyện + an toàn.
 *
 * Một textarea tự do kèm danh sách gợi ý (không bắt buộc trả lời từng ý), và
 * câu hỏi an toàn tức thì. Câu chuyện KHÔNG chỉ tham vấn viên được đọc: nó
 * được gửi tới nhà cung cấp AI để tạo bản nháp 5P, và chuyên gia có thẩm
 * quyền sẽ xem lại.
 *
 * @param {{ intakeText: string, safetyAnswer: string,
 *   onIntakeTextChange: (value: string) => void,
 *   onSafetyAnswerChange: (value: string) => void }} props
 */
export function StoryStep({ intakeText, safetyAnswer, onIntakeTextChange, onSafetyAnswerChange }) {
  const charCount = intakeText.trim().length

  return (
    <div className="space-y-8">
      <StepHeading
        title="Bạn đang mang điều gì nặng nhất?"
        description="Viết như đang kể cho một người bạn. Không cần văn vẻ, chỉ cần thật. Nội dung này được gửi tới nhà cung cấp AI để tạo bản nháp 5P, và chuyên gia có thẩm quyền sẽ xem lại trước khi gặp bạn."
      />

      <section aria-label="Gợi ý kể chuyện" className="cbt-surface p-5">
        <h3 className="text-sm font-semibold text-slate-700">Có thể kể về</h3>
        <ul role="list" className="mt-2 space-y-1.5 text-[15px] leading-relaxed text-slate-600">
          {NARRATIVE_HINTS.map((hint) => (
            <li key={hint} className="flex gap-2">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600"
              />
              <span>{hint}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-slate-500">
          Đây chỉ là gợi ý — kể điều gì quan trọng với bạn trước cũng được.
        </p>
      </section>

      <div>
        <label
          htmlFor="intake-description"
          className="mb-2 block px-1 text-sm font-semibold text-slate-700"
        >
          Mô tả tự do{' '}
          <span className="text-rose-600" aria-hidden="true">
            *
          </span>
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
        <SafetySelect value={safetyAnswer} onChange={onSafetyAnswerChange} />
      </section>
    </div>
  )
}
