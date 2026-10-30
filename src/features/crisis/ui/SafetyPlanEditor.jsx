import { Heart, Plus, X } from 'lucide-react'
import { useState } from 'react'

import { cn } from '@/lib/utils'

/** Stanley-Brown sections, in the order the plan is meant to be followed. */
const SAFETY_PLAN_SECTIONS = [
  {
    key: 'warningSigns',
    title: 'Dấu hiệu cảnh báo',
    description: 'Suy nghĩ, hình ảnh, tâm trạng hoặc hành vi cho thấy khủng hoảng sắp đến.',
    example: 'Ví dụ: nghĩ "không còn gì để sống", tự cô lập',
  },
  {
    key: 'internalCoping',
    title: 'Tự đối phó',
    description: 'Việc bạn tự làm, không cần liên hệ ai, để dịu lại.',
    example: 'Ví dụ: thở 4-7-8, đi bộ 15 phút',
  },
  {
    key: 'socialDistractions',
    title: 'Người và nơi giúp phân tâm',
    description: 'Những nơi hoặc người giúp bạn rời khỏi dòng suy nghĩ đó.',
    example: 'Ví dụ: gọi bạn, ra công viên',
  },
  {
    key: 'supportContacts',
    title: 'Người có thể nhờ giúp',
    description: 'Gia đình, bạn bè bạn có thể gọi khi khủng hoảng. Nhớ lưu số.',
    example: 'Ví dụ: Mẹ - 09xx, bạn thân - 09xx',
  },
  {
    key: 'professionalContacts',
    title: 'Chuyên gia và cơ sở y tế',
    description: 'Tham vấn viên, đường dây nóng, bệnh viện.',
    example: 'Ví dụ: tham vấn viên - 09xx, 111',
  },
  {
    key: 'lethalMeans',
    title: 'Làm môi trường an toàn hơn',
    description: 'Cất, khóa hoặc nhờ người khác giữ những vật có thể gây hại.',
    example: 'Ví dụ: khóa thuốc, nhờ người thân giữ dao',
  },
]

const REASONS_SECTION = {
  key: 'reasonsToLive',
  title: 'Lý do để sống',
  description: 'Những điều khiến cuộc sống có ý nghĩa với bạn. Phần này là tùy chọn.',
  example: 'Ví dụ: con mèo của mình, chuyến đi năm sau',
}

function PlanSection({ index, section, items, onAdd, onRemove, optional }) {
  const [draft, setDraft] = useState('')
  const headingId = `plan-${section.key}`

  const submit = () => {
    if (!draft.trim()) return
    onAdd(section.key, draft)
    setDraft('')
  }

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <div className="px-1">
        <h3 id={headingId} className="text-xl font-bold tracking-[-0.01em] text-slate-900">
          {index ? <span className="mr-2 tabular-nums text-brand-700">{index}</span> : null}
          {section.title}
        </h3>
        <p className="mt-0.5 text-sm leading-snug text-slate-600">{section.description}</p>
      </div>

      <div className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden">
        {items.length > 0 ? (
          <ul role="list" className="divide-y divide-slate-900/[0.06]">
            {items.map((item, i) => (
              <li
                key={`${item}-${i}`}
                role="listitem"
                className="flex items-center gap-3 px-5 py-3"
              >
                {optional ? (
                  <Heart className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
                ) : null}
                <span className="min-w-0 flex-1 break-words text-[17px] text-slate-900">
                  {item}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(section.key, i)}
                  aria-label={`Xóa: ${item}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 active:bg-slate-100"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex items-center gap-2 px-5 py-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                submit()
              }
            }}
            aria-label={`Thêm vào: ${section.title}`}
            placeholder={section.example}
            className="min-h-11 flex-1 bg-transparent text-[17px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!draft.trim()}
            aria-label={`Thêm vào: ${section.title}`}
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition-opacity duration-100 active:scale-95',
              !draft.trim() && 'opacity-30',
            )}
          >
            <Plus className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  )
}

/**
 * Step 2 of the crisis page. The completion meter leads, then the six
 * Stanley-Brown sections as inset groups, then the optional reasons section.
 */
export function SafetyPlanEditor({ plan, completion, isSaving, onAdd, onRemove, onBack, onSave }) {
  return (
    <div className="space-y-8">
      <section aria-label="Tiến độ Safety Plan" className="cbt-surface ed-rise p-6 sm:p-8">
        <p className="text-sm font-semibold text-brand-700">Stanley-Brown Safety Plan</p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-7xl font-bold leading-none tracking-[-0.045em] tabular-nums text-slate-900">
            {completion}
          </span>
          <span className="text-2xl font-semibold text-slate-600">%</span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={completion}
          aria-label="Mức hoàn thành Safety Plan"
          className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200"
        >
          <div
            className="h-full rounded-full bg-brand-600 transition-[width] duration-500"
            style={{ width: `${completion}%` }}
          />
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Điền lần lượt sáu phần. Khi khủng hoảng đến, bạn chỉ cần làm theo đúng thứ tự.
        </p>
      </section>

      {SAFETY_PLAN_SECTIONS.map((s, i) => (
        <PlanSection
          key={s.key}
          index={i + 1}
          section={s}
          items={plan[s.key] || []}
          onAdd={onAdd}
          onRemove={onRemove}
        />
      ))}

      <PlanSection
        section={REASONS_SECTION}
        items={plan.reasonsToLive || []}
        onAdd={onAdd}
        onRemove={onRemove}
        optional
      />

      <nav
        aria-label="Điều hướng Safety Plan"
        className="sticky bottom-0 -mx-4 flex items-center justify-between gap-3 border-t border-slate-900/[0.06] bg-white/85 px-4 py-3 backdrop-blur-xl"
      >
        <button
          type="button"
          onClick={onBack}
          disabled={isSaving}
          className="inline-flex min-h-11 items-center rounded-full px-5 text-[17px] font-semibold text-brand-700 active:bg-slate-100 disabled:opacity-40"
        >
          Quay lại
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className="inline-flex min-h-11 items-center rounded-full bg-brand-600 px-6 text-[17px] font-semibold text-white transition-transform duration-100 active:scale-[0.98] disabled:opacity-40"
        >
          {isSaving ? 'Đang lưu…' : 'Lưu Safety Plan'}
        </button>
      </nav>
    </div>
  )
}
