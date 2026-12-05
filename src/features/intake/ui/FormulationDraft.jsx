import { ClipboardList } from 'lucide-react'

import { StepHeading } from './StepHeading'

/**
 * Bản nháp 5P do AI tạo.
 *
 * Đây là bản NHÁP, không phải chẩn đoán: nó cần chuyên gia có thẩm quyền
 * xem lại trước khi dùng để tìm tham vấn viên. Vì vậy UI luôn nói rõ điều
 * đó, và hiển thị danh sách `missingInformation` để người dùng biết phần nào
 * còn thiếu.
 *
 * @param {import('../data/useIntake').Formulation | null} formulation
 */
export function FormulationDraft({ formulation }) {
  if (!formulation) {
    return (
      <p role="status" className="cbt-surface p-6 text-slate-600">
        AI chưa tạo được bản nháp. Bạn vẫn có thể xem các tham vấn viên được đề xuất.
      </p>
    )
  }

  const groups = [
    { key: 'presentingProblems', title: 'Vấn đề hiện tại', items: formulation.presentingProblems },
    {
      key: 'predisposingFactors',
      title: 'Yếu tố dễ có (nền tảng)',
      items: formulation.predisposingFactors,
    },
    {
      key: 'precipitatingFactors',
      title: 'Yếu tố thúc đẩy (gần đây)',
      items: formulation.precipitatingFactors,
    },
    {
      key: 'perpetuatingFactors',
      title: 'Yếu tố duy trì (vòng lặp)',
      items: formulation.perpetuatingFactors,
    },
    {
      key: 'protectiveFactors',
      title: 'Yếu tố bảo vệ',
      items: formulation.protectiveFactors,
    },
  ].filter((group) => Array.isArray(group.items) && group.items.length > 0)

  const risk = formulation.riskAssessment
  const severityLabel = {
    minimal: 'Rất nhẹ',
    mild: 'Nhẹ',
    moderate: 'Trung bình',
    'moderately-severe': 'Khá nặng',
    severe: 'Nặng',
  }
  /** Mức rủi ro tới từ API là token kỹ thuật — hiển thị bằng tiếng Việt. */
  const riskLevelLabel = {
    low: 'Thấp',
    moderate: 'Trung bình',
    high: 'Cao',
    unknown: 'Không xác định',
  }

  return (
    <div className="space-y-6">
      <StepHeading
        title="Bản nháp 5P của bạn"
        description="AI tổng hợp từ câu chuyện bạn kể. Đây là bản nháp tham khảo, không phải chẩn đoán, và cần chuyên gia có thẩm quyền xem lại trước khi dùng."
      />

      <div
        role="status"
        className="flex items-start gap-3 rounded-2xl bg-sky-50 px-5 py-4 text-sky-900"
      >
        <ClipboardList className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="text-[15px] leading-relaxed">
          <strong className="font-semibold">Bản nháp AI, không phải chẩn đoán.</strong> Chuyên gia
          được cấp phép sẽ xem lại hồ sơ của bạn và điều chỉnh lại những điểm này trước khi gặp bạn.
        </p>
      </div>

      {risk ? (
        <section className="cbt-surface p-5" aria-label="Đánh giá mức rủi ro">
          <h3 className="text-lg font-semibold text-slate-900">Mức rủi ro được ghi nhận</h3>
          <p className="mt-1 text-sm text-slate-600">
            Mức rủi ro không phải lý do để bị loại khỏi chăm sóc. Nó chỉ quyết định có cần thêm hỗ
            trợ khẩn cấp nào.
          </p>
          <dl className="mt-3 grid gap-2 text-[15px] sm:grid-cols-2">
            <div>
              <dt className="text-slate-600">Mức rủi ro</dt>
              <dd className="font-semibold text-slate-900">
                {riskLevelLabel[risk.level] ?? risk.level}
              </dd>
            </div>
            {formulation.severity ? (
              <div>
                <dt className="text-slate-600">Mức độ triệu chứng</dt>
                <dd className="font-semibold text-slate-900">
                  {severityLabel[formulation.severity] ?? formulation.severity}
                </dd>
              </div>
            ) : null}
          </dl>
          {risk.rationale ? (
            <p className="mt-3 text-[15px] leading-relaxed text-slate-700">{risk.rationale}</p>
          ) : null}
        </section>
      ) : null}

      {groups.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {groups.map((group) => (
            <section key={group.key} className="cbt-surface p-5" aria-label={group.title}>
              <h3 className="text-lg font-semibold text-slate-900">{group.title}</h3>
              <ul
                role="list"
                className="mt-2 space-y-1.5 text-[15px] leading-relaxed text-slate-700"
              >
                {group.items.map((item, index) => (
                  <li key={`${group.key}-${index}`} className="flex gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}

      {formulation.cbtHypothesis ? (
        <section className="cbt-surface p-5" aria-label="Giả thuyết CBT">
          <h3 className="text-lg font-semibold text-slate-900">Giả thuyết CBT sơ bộ</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-slate-700">
            {formulation.cbtHypothesis}
          </p>
        </section>
      ) : null}

      {Array.isArray(formulation.suggestedSpecialties) &&
      formulation.suggestedSpecialties.length > 0 ? (
        <section className="cbt-surface p-5" aria-label="Chuyên môn được gợi ý">
          <h3 className="text-lg font-semibold text-slate-900">Chuyên môn được gợi ý</h3>
          <ul role="list" className="mt-2 flex flex-wrap gap-2">
            {formulation.suggestedSpecialties.map((specialty) => (
              <li
                key={specialty}
                className="rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700"
              >
                {specialty}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {Array.isArray(formulation.missingInformation) &&
      formulation.missingInformation.length > 0 ? (
        <section className="cbt-surface p-5" aria-label="Thông tin còn thiếu">
          <h3 className="text-lg font-semibold text-slate-900">Chuyên gia có thể hỏi thêm</h3>
          <ul role="list" className="mt-2 space-y-1.5 text-[15px] leading-relaxed text-slate-700">
            {formulation.missingInformation.map((item, index) => (
              <li key={`missing-${index}`} className="flex gap-2">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
