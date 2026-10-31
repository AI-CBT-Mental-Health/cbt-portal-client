import { ChevronRight } from 'lucide-react'

import { formatLongDate, SCALE_KEYS, SCALES } from '../domain/scales'

import { Button } from '@/components/ui/button'

/**
 * Grouped list (iOS Settings style) to pick which questionnaire to take.
 *
 * @param {object} props
 * @param {Record<string, object[]>} props.histories - newest first, keyed by scale
 * @param {(scaleKey: string) => void} props.onStart
 */
export function AssessmentStart({ histories, onStart }) {
  return (
    <ul className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
      {SCALE_KEYS.map((key) => {
        const scale = SCALES[key]
        const last = histories[key][0]
        return (
          <li key={key}>
            <Button
              variant="ghost"
              onClick={() => onStart(key)}
              className="h-auto min-h-[4.5rem] w-full justify-between gap-4 px-5 py-3 text-left font-normal hover:bg-slate-900/[0.03] active:scale-[0.99] active:bg-slate-900/[0.06] sm:px-6"
            >
              <span className="min-w-0">
                <span className="block text-[17px] font-semibold text-slate-900">
                  {scale.label} · {scale.name}
                </span>
                <span className="mt-0.5 block text-sm text-slate-500">
                  {scale.questions.length} câu · khoảng {scale.minutes} phút
                  {last?.assessedAt ? ` · làm gần nhất ${formatLongDate(last.assessedAt)}` : ''}
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            </Button>
          </li>
        )
      })}
    </ul>
  )
}
