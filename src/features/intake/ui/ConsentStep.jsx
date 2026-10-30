import { Check } from 'lucide-react'

import { BreathAnchor } from './BreathAnchor'
import { StepHeading } from './StepHeading'

import { cn } from '@/lib/utils'

const TERMS = [
  {
    title: 'Bốn đến tám buổi trị liệu.',
    desc: 'Brief CBT qua video hoặc chat ẩn danh, kèm bài tập về nhà mỗi tuần. Không cam kết dài hạn, bạn dừng khi thấy đủ.',
  },
  {
    title: 'Mọi thứ được giữ kín.',
    desc: 'Tuân thủ chuẩn HIPAA. Chỉ bạn và tham vấn viên được chọn đọc được. Không bên thứ ba, không dữ liệu bán ra ngoài.',
  },
  {
    title: 'Bạn có thể dừng lại bất cứ lúc nào.',
    desc: 'Hệ thống hỗ trợ tâm lý, không thay thế chẩn đoán y khoa. Bạn có toàn quyền rút lui, không cần giải thích.',
  },
]

const PHONE_LINK = 'font-semibold text-slate-900 underline decoration-slate-400 underline-offset-4'

/** Step 1: three things to know, consent, then the breath that starts the flow. */
export function ConsentStep({ consent, onConsentChange, onBegin }) {
  return (
    <div className="space-y-8">
      <StepHeading title="Trước khi bắt đầu, có ba điều cần bạn biết" />

      <ol className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
        {TERMS.map((t, i) => (
          <li key={t.title} role="listitem" className="flex gap-4 px-5 py-5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700"
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <div>
              <h3 className="text-[17px] font-semibold text-slate-900">{t.title}</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{t.desc}</p>
            </div>
          </li>
        ))}
      </ol>

      <p className="rounded-2xl bg-amber-50 px-5 py-4 text-sm leading-relaxed text-amber-900">
        <strong className="font-semibold">Nếu bạn đang trong tình huống khẩn cấp,</strong> hãy gọi{' '}
        <a href="tel:115" className={PHONE_LINK}>
          115
        </a>{' '}
        (cấp cứu y tế) hoặc{' '}
        <a href="tel:111" className={PHONE_LINK}>
          111
        </a>{' '}
        (bảo vệ trẻ em) ngay lập tức. Hệ thống này không dành cho tình huống nguy hiểm.
      </p>

      <label className="flex cursor-pointer items-center gap-3 text-[15px] text-slate-700">
        <span
          className={cn(
            'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors duration-100',
            consent ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white',
          )}
          aria-hidden="true"
        >
          {consent ? <Check className="h-4 w-4" strokeWidth={3} /> : null}
        </span>
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => onConsentChange(e.target.checked)}
          className="sr-only"
        />
        <span>
          Tôi đã đọc và <span className="font-semibold text-slate-900">đồng ý</span> với ba điều
          trên.
        </span>
      </label>

      <BreathAnchor ready={consent} onClick={onBegin} />
    </div>
  )
}
