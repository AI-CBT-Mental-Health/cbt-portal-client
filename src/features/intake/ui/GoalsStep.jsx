import { StepHeading } from './StepHeading'

import { Textarea } from '@/components/ui/input'
import { MultiSelect } from '@/components/ui/multi-select'

const CANDIDATES = [
  {
    value: 'Giảm lo lắng hằng ngày',
    label: 'Giảm lo lắng hằng ngày',
    desc: 'Bớt cảm giác bất an không rõ nguyên nhân',
  },
  {
    value: 'Cải thiện giấc ngủ',
    label: 'Cải thiện giấc ngủ',
    desc: 'Ngủ sâu hơn, thức dậy tỉnh táo hơn',
  },
  {
    value: 'Tăng hoạt động tích cực',
    label: 'Tăng hoạt động tích cực',
    desc: 'Làm những điều khiến mình vui trở lại',
  },
  {
    value: 'Nhận diện suy nghĩ tiêu cực',
    label: 'Nhận diện suy nghĩ tiêu cực',
    desc: 'Đặt tên được những vòng suy nghĩ lặp lại',
  },
  {
    value: 'Xây dựng kỹ năng thư giãn',
    label: 'Xây dựng kỹ năng thư giãn',
    desc: 'Có một vài kỹ thuật để tự điều chỉnh',
  },
  {
    value: 'Cải thiện quan hệ',
    label: 'Cải thiện quan hệ',
    desc: 'Giao tiếp với người thân, bạn bè tốt hơn',
  },
  {
    value: 'Tăng động lực công việc',
    label: 'Tăng động lực công việc',
    desc: 'Tìm lại ý nghĩa và hứng khởi',
  },
  {
    value: 'Quản lý cơn hoảng sợ',
    label: 'Quản lý cơn hoảng sợ',
    desc: 'Có phản ứng thay thế khi lo lắng dâng lên',
  },
]

/** Step 4: one broad goal in the user's words, plus optional quick picks. */
export function GoalsStep({ goals, onChange }) {
  const picked = goals.operationalGoals ?? []

  return (
    <div className="space-y-8">
      <StepHeading title="Nếu mọi thứ tốt hơn sau tám tuần, bạn sẽ thấy mình như thế nào?" />

      <div>
        <label
          htmlFor="broad-goal"
          className="mb-2 block px-1 text-sm font-semibold text-slate-700"
        >
          Mục tiêu chính <span className="text-rose-600">*</span>
        </label>
        <Textarea
          id="broad-goal"
          value={goals.broadGoal}
          onChange={(e) => onChange({ ...goals, broadGoal: e.target.value })}
          placeholder="Mình muốn…"
          rows={3}
          className="cbt-surface w-full resize-none px-5 py-4 text-[17px] leading-relaxed text-slate-900 placeholder:text-slate-400"
        />
        <p className="mt-2 px-1 text-sm text-slate-600">
          Gợi ý: dùng mẫu{' '}
          <strong className="font-semibold text-slate-800">“Mình muốn … trong vòng … tuần”</strong>{' '}
          để dễ đo lường hơn.
        </p>
      </div>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between px-1">
          <h3
            id="quick-goals-label"
            className="text-xl font-bold tracking-[-0.01em] text-slate-900"
          >
            Hoặc chọn nhanh
          </h3>
          {picked.length > 0 ? (
            <span className="text-sm tabular-nums text-slate-600">{picked.length} mục tiêu</span>
          ) : null}
        </div>
        <MultiSelect
          id="quick-goals"
          ariaLabelledBy="quick-goals-label"
          placeholder="Chọn một hoặc nhiều mục tiêu"
          options={CANDIDATES}
          value={picked}
          onChange={(next) => onChange({ ...goals, operationalGoals: next })}
          className="min-h-11"
        />
      </section>
    </div>
  )
}
