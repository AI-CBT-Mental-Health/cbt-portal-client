import { StepHeading } from './StepHeading'

import { Checkbox } from '@/components/ui/checkbox'

/**
 * Phần mở đầu: ba điều cần biết và ô đồng ý.
 *
 * Nội dung phải mô tả đúng điều hệ thống làm: narrative ĐƯỢC gửi tới nhà
 * cung cấp AI để tạo bản nháp 5P, và bản nháp sẽ được chuyên gia có thẩm
 * quyền xem lại. Không hứa "tuân thủ HIPAA" hay "không có bên thứ ba" — hai
 * điều đó không đúng với kiến trúc hiện tại.
 */
const TERMS = [
  {
    title: 'Bốn đến tám buổi trị liệu.',
    desc: 'Brief CBT qua video hoặc chat ẩn danh, kèm bài tập về nhà mỗi tuần. Không cam kết dài hạn, bạn dừng khi thấy đủ.',
  },
  {
    title: 'Câu chuyện của bạn được gửi tới nhà cung cấp AI.',
    desc: 'Để tạo bản nháp 5P, nội dung bạn viết được gửi tới nhà cung cấp dịch vụ AI theo thỏa thuận bảo mật của họ. Họ không dùng nó để chẩn đoán hay huấn luyện mô hình.',
  },
  {
    title: 'Bản nháp sẽ có chuyên gia có thẩm quyền xem lại.',
    desc: 'Bản nháp 5P chỉ là gợi ý, không phải chẩn đoán. Chuyên gia được cấp phép đọc hồ sơ của bạn sẽ xem lại trước khi đề xuất hướng điều trị.',
  },
  {
    title: 'Bạn có thể dừng lại bất cứ lúc nào.',
    desc: 'Hệ thống hỗ trợ tâm lý, không thay thế chẩn đoán y khoa. Bạn có toàn quyền rút lui, không cần giải thích.',
  },
]

const PHONE_LINK = 'font-semibold text-slate-900 underline decoration-slate-400 underline-offset-4'

/**
 * @param {{ consent: boolean, onConsentChange: (value: boolean) => void }} props
 */
export function ConsentStep({ consent, onConsentChange }) {
  return (
    <div className="space-y-6">
      <StepHeading
        title="Trước khi bắt đầu, có bốn điều cần bạn biết"
        description="Đọc nhanh bốn điều dưới đây, rồi kể câu chuyện của bạn ở phần tiếp theo."
      />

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

      <label
        htmlFor="intake-consent"
        className="flex cursor-pointer items-center gap-3 text-[15px] text-slate-700"
      >
        <Checkbox
          id="intake-consent"
          checked={consent}
          onCheckedChange={(v) => onConsentChange(v === true)}
          className="size-6 rounded-full"
        />
        <span>
          Tôi đã đọc và <span className="font-semibold text-slate-900">đồng ý</span> với bốn điều
          trên.
        </span>
      </label>
    </div>
  )
}
