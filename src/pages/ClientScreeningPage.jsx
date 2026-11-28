import { useMemo, useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { ContextAssistant } from '@/features/ai/ui/ContextAssistant'
import {
  useGad7History,
  usePhq9History,
  useScoreGad7,
  useScorePhq9,
} from '@/features/clinical/data/useClinical'
import { SCALE_KEYS, SCALES } from '@/features/screening/domain/scales'
import { AssessmentFlow } from '@/features/screening/ui/AssessmentFlow'
import { AssessmentStart } from '@/features/screening/ui/AssessmentStart'
import { ResultCard } from '@/features/screening/ui/ResultCard'
import { TrendSection } from '@/features/screening/ui/TrendSection'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

function SectionTitle({ id, children }) {
  return (
    <h2 id={id} className="mb-3 px-1 text-2xl font-bold tracking-[-0.02em] text-slate-900">
      {children}
    </h2>
  )
}

/**
 * @file ClientScreeningPage — sàng lọc lâm sàng định kỳ của client.
 *
 * Kết quả gần nhất (PHQ-9 + GAD-7), tiến triển theo thời gian (khi có từ 2 lần
 * đo) và bài đánh giá mới, mỗi lần một câu. Dữ liệu đọc từ BE; điểm do BE chấm.
 */
export function ClientScreeningPage() {
  const push = useToastStore((s) => s.push)
  const { data: phqData } = usePhq9History()
  const { data: gadData } = useGad7History()
  const scorePhq9 = useScorePhq9()
  const scoreGad7 = useScoreGad7()
  const [activeKey, setActiveKey] = useState(null)

  const histories = useMemo(
    () => ({ phq9: phqData?.phq9 || [], gad7: gadData?.gad7 || [] }),
    [phqData, gadData],
  )
  const trendKeys = SCALE_KEYS.filter((key) => histories[key].length >= 2)
  const isPending = scorePhq9.isPending || scoreGad7.isPending

  const submit = async (answers) => {
    const scale = SCALES[activeKey]
    const mutation = activeKey === 'phq9' ? scorePhq9 : scoreGad7
    try {
      const result = await mutation.mutateAsync({ answers })
      push(
        'success',
        `${scale.label}: ${result.score}/${scale.max} — ${result.severity?.label || ''}`,
      )
      if (result.crisis) {
        push('error', 'Câu 9 cho thấy ý nghĩ tự hại. Hãy liên hệ đường dây 115/111.')
      }
      setActiveKey(null)
    } catch (err) {
      push('error', err?.message || `Không lưu được kết quả ${scale.label}.`)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-12 py-6 sm:py-8">
      <ClientPageHeader
        title="Sàng lọc định kỳ"
        description="Hai bài đo ngắn giúp bạn và tham vấn viên thấy mình đang tiến triển thế nào. Điểm giảm là dấu hiệu tốt."
      />

      <ContextAssistant
        capability="progress"
        title="Hiểu kết quả cùng AI"
        contextVersion={JSON.stringify(histories)}
      />

      <section aria-labelledby="screening-latest" className="cbt-reveal">
        <SectionTitle id="screening-latest">Kết quả gần nhất</SectionTitle>
        <div className="grid auto-rows-fr items-stretch gap-4 md:grid-cols-2">
          {SCALE_KEYS.map((key) => (
            <ResultCard
              key={key}
              scale={SCALES[key]}
              history={histories[key]}
              onStart={setActiveKey}
            />
          ))}
        </div>
      </section>

      {trendKeys.length > 0 ? (
        <section aria-labelledby="screening-trend" className="cbt-reveal">
          <SectionTitle id="screening-trend">Tiến triển</SectionTitle>
          <TrendSection histories={histories} scaleKeys={trendKeys} />
        </section>
      ) : null}

      <section aria-labelledby="screening-new" className="cbt-reveal">
        <SectionTitle id="screening-new">Đánh giá mới</SectionTitle>
        {activeKey ? (
          <AssessmentFlow
            key={activeKey}
            scale={SCALES[activeKey]}
            isPending={isPending}
            onSubmit={submit}
            onClose={() => setActiveKey(null)}
          />
        ) : (
          <AssessmentStart histories={histories} onStart={setActiveKey} />
        )}
      </section>
    </div>
  )
}
