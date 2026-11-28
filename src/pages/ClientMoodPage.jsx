import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { ContextAssistant } from '@/features/ai/ui/ContextAssistant'
import { useCreateMoodLog, useMoodLogs } from '@/features/clinical/data/useClinical'
import { computeStreak, countLoggedDays, MOODS, recentDays } from '@/features/mood/domain/moods'
import { MoodBloom } from '@/features/mood/ui/MoodBloom'
import { MoodHistory } from '@/features/mood/ui/MoodHistory'
import { MoodSlider } from '@/features/mood/ui/MoodSlider'
import { WeekTrend } from '@/features/mood/ui/WeekTrend'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

function Numeral({ value, label }) {
  return (
    <div>
      <div className="text-5xl font-bold leading-none tracking-[-0.045em] text-slate-900 tabular-nums">
        {value}
      </div>
      <div className="mt-2 text-sm text-slate-600">{label}</div>
    </div>
  )
}

function HistoryBody({ isLoading, isError, logs }) {
  if (isLoading) {
    return <div className="cbt-surface px-6 py-8 text-center text-sm text-slate-600">Đang tải…</div>
  }
  if (isError) {
    return (
      <div
        role="alert"
        className="rounded-2xl bg-rose-50 px-6 py-5 text-sm text-rose-900 ring-1 ring-rose-200"
      >
        Không tải được lịch sử. Thử lại nhé.
      </div>
    )
  }
  if (logs.length === 0) {
    return (
      <div className="cbt-surface px-6 py-10 text-center">
        <p className="text-base font-medium text-slate-900">Chưa có ngày nào.</p>
        <p className="mt-1 text-sm text-slate-600">Bắt đầu bằng cách chọn cảm xúc hôm nay.</p>
      </div>
    )
  }
  return <MoodHistory logs={logs} />
}

/**
 * @file ClientMoodPage — nhật ký tâm trạng.
 *
 * Nhân vật chính là khoảnh khắc "hôm nay bạn thế nào": một bloom lớn đổi màu
 * và nở theo thanh trượt. Mọi thứ khác (quỹ đạo 7 ngày, chuỗi ngày, lịch sử)
 * chỉ là bối cảnh phụ cho khoảnh khắc đó, nên nằm bên dưới và nhẹ hơn.
 */
export function ClientMoodPage() {
  const push = useToastStore((s) => s.push)
  const { data, isLoading, isError } = useMoodLogs()
  const createMoodLog = useCreateMoodLog()
  const [today, setToday] = useState(null)
  const [note, setNote] = useState('')

  const logs = data?.moods || []
  const selectedMood = today === null ? null : MOODS[today - 1]

  const save = async () => {
    if (!today) return
    try {
      await createMoodLog.mutateAsync({ mood: today, note: note.trim() || undefined })
      setToday(null)
      setNote('')
      push('success', 'Đã ghi lại hôm nay.')
    } catch (err) {
      push('error', err?.message || 'Không lưu được. Thử lại nhé.')
    }
  }

  return (
    <div className="care-mood-page mx-auto w-full max-w-6xl space-y-8 py-6 sm:py-8">
      <ClientPageHeader
        title="Nhật ký tâm trạng"
        description="Vài giây mỗi ngày để nhận ra điều đang diễn ra với bạn."
      />

      <ContextAssistant
        capability="progress"
        title="Nhìn lại tiến triển cùng AI"
        contextVersion={JSON.stringify(logs)}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section
          aria-labelledby="mood-today"
          className="cbt-surface ed-rise overflow-hidden p-5 sm:p-8"
        >
          <h2 id="mood-today" className="text-center text-base font-medium text-slate-600">
            Hôm nay bạn cảm thấy thế nào?
          </h2>

          <div className="mt-2">
            <MoodBloom mood={selectedMood} />
          </div>

          <p
            aria-live="polite"
            className={`min-h-[3.25rem] text-center text-5xl font-bold leading-[1.1] tracking-[-0.045em] sm:text-6xl sm:min-h-[4rem] ${
              selectedMood ? 'text-slate-900' : 'text-slate-300'
            }`}
          >
            {selectedMood ? selectedMood.label : 'Kéo để chọn'}
          </p>

          <div className="mt-4">
            <MoodSlider value={today} onChange={setToday} />
          </div>

          {selectedMood && (
            <div className="ed-scale-in mt-6 border-t border-slate-900/[0.06] pt-5">
              <label htmlFor="mood-note" className="block text-sm font-semibold text-slate-900">
                Ghi chú <span className="font-normal text-slate-500">(không bắt buộc)</span>
              </label>
              <Textarea
                id="mood-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Chuyện gì đang xảy ra hôm nay?"
                rows={3}
                className="mt-2 w-full resize-none rounded-2xl border-0 bg-slate-900/[0.04] px-4 py-3 text-base leading-relaxed text-slate-900 placeholder:text-slate-500 focus:bg-white"
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-600">
                  {note.trim()
                    ? 'Ghi chú sẽ giúp tham vấn viên hiểu bạn hơn.'
                    : 'Bỏ trống vẫn lưu được.'}
                </p>
                <Button variant="brand" onClick={save} disabled={createMoodLog.isPending}>
                  {createMoodLog.isPending ? 'Đang lưu…' : `Lưu "${selectedMood.label}"`}
                </Button>
              </div>
            </div>
          )}
        </section>

        <div className="min-w-0 space-y-6">
          <section aria-labelledby="mood-week" className="cbt-surface p-5 sm:p-6">
            <h2 id="mood-week" className="text-xl font-semibold text-slate-900 sm:text-2xl">
              7 ngày gần đây
            </h2>
            <div className="mt-4">
              <WeekTrend days={recentDays(logs)} />
            </div>
            <div
              role="region"
              aria-label="Thống kê"
              className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-900/[0.06] pt-5"
            >
              <Numeral value={computeStreak(logs)} label="ngày liên tiếp" />
              <Numeral value={countLoggedDays(logs)} label="ngày đã ghi" />
            </div>
          </section>

          <section aria-labelledby="mood-history">
            <h2
              id="mood-history"
              className="mb-3 px-1 text-xl font-semibold text-slate-900 sm:text-2xl"
            >
              Những ngày đã qua
            </h2>
            <HistoryBody isLoading={isLoading} isError={isError} logs={logs} />
          </section>
        </div>
      </div>
    </div>
  )
}
