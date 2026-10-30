import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { Button } from '@/components/ui'
import { useCreateMoodLog, useMoodLogs } from '@/features/clinical/data/useClinical'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

/**
 * Mood scale 1-5 với emoji. BE lưu 0-10 (`MoodLog.mood`) nên hook
 * `useCreateMoodLog` quy đổi khi ghi và `toMoodValue` quy đổi khi đọc.
 * Giữ thang 1-5 ở UI vì 5 emoji dễ chọn hơn 11 mức — nhưng phải là con số
 * thống nhất khi ra khỏi DB, không thì bác sĩ đọc "mood 3/10" trong khi bệnh
 * nhân đã chọn mức trung bình.
 */
const MOODS = [
  { value: 1, label: 'Rất tệ', emoji: '😢', accent: '#fca5a5' },
  { value: 2, label: 'Tệ', emoji: '😔', accent: '#fdba74' },
  { value: 3, label: 'Bình thường', emoji: '😐', accent: '#fcd34d' },
  { value: 4, label: 'Tốt', emoji: '🙂', accent: '#86efac' },
  { value: 5, label: 'Rất tốt', emoji: '😄', accent: '#6ee7b7' },
]

/** 0-10 của BE → 1-5 của UI (làm tròn về mức gần nhất). */
function toMoodValue(raw) {
  const n = Number(raw)
  if (!Number.isFinite(n)) return 3
  return Math.min(5, Math.max(1, Math.round(n / 2) + 1))
}

function toIsoDay(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** `loggedOn` là cột DATE nên BE trả về `YYYY-MM-DD`. */
function formatShortDate(value) {
  if (!value) return ''
  const iso = String(value).slice(0, 10)
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  const now = new Date()
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (iso === toIsoDay(now)) return 'Hôm nay'
  if (iso === toIsoDay(yesterday)) return 'Hôm qua'
  return `${d}/${m}/${y}`
}

/** Date đầy đủ cho dòng phụ. */
function formatFullDate(value) {
  if (!value) return ''
  const iso = String(value).slice(0, 10)
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d} tháng ${m}, ${y}`
}

function Stat({ value, label }) {
  return (
    <div className="cbt-surface p-5">
      <div className="text-4xl font-semibold leading-none tracking-[-0.03em] text-slate-900 tabular-nums">
        {value}
      </div>
      <div className="mt-2 text-sm text-slate-600">{label}</div>
    </div>
  )
}

export function ClientMoodPage() {
  const push = useToastStore((s) => s.push)
  const { data, isLoading, isError } = useMoodLogs()
  const createMoodLog = useCreateMoodLog()
  const [today, setToday] = useState(null)
  const [note, setNote] = useState('')

  const logs = data?.moods || []
  const selectedMood = today === null ? null : MOODS[today - 1]

  /** Tính streak: đếm ngày liên tiếp tính từ hôm nay hoặc hôm qua. */
  const streak = (() => {
    let count = 0
    const todayDate = new Date()
    todayDate.setHours(0, 0, 0, 0)
    for (let i = 0; i < logs.length; i++) {
      const d = new Date(todayDate)
      d.setDate(d.getDate() - i)
      const iso = toIsoDay(d)
      if (logs.find((l) => String(l.loggedOn).slice(0, 10) === iso)) {
        count++
      } else if (i > 0) {
        break
      }
    }
    return count
  })()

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
    <div className="mx-auto w-full max-w-3xl space-y-8 py-6 sm:py-8">
      <ClientPageHeader
        title="Nhật ký tâm trạng"
        description="Vài giây mỗi ngày để nhận ra điều đang diễn ra với bạn."
      />

      <section aria-labelledby="mood-today" className="cbt-surface ed-rise p-5 sm:p-6">
        <h2 id="mood-today" className="text-xl font-semibold text-slate-900 sm:text-2xl">
          Hôm nay bạn cảm thấy thế nào?
        </h2>

        <div role="group" aria-label="Chọn tâm trạng" className="mt-5 grid grid-cols-5 gap-2">
          {MOODS.map((m) => {
            const selected = today === m.value
            return (
              <button
                key={m.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setToday(selected ? null : m.value)}
                className={`group flex flex-col items-center gap-1.5 rounded-2xl px-1 py-3 transition-[background-color,box-shadow,transform] duration-100 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                  selected
                    ? 'bg-brand-50 ring-2 ring-brand-600'
                    : 'bg-slate-900/[0.04] hover:bg-slate-900/[0.07]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`text-3xl transition-transform duration-200 ease-[var(--ease-spring)] sm:text-4xl ${
                    selected ? 'scale-110' : 'group-hover:scale-105'
                  }`}
                >
                  {m.emoji}
                </span>
                <span
                  className={`text-center text-xs leading-tight ${
                    selected ? 'font-semibold text-slate-900' : 'font-medium text-slate-600'
                  }`}
                >
                  {m.label}
                </span>
              </button>
            )
          })}
        </div>

        {selectedMood && (
          <div className="ed-scale-in mt-6 border-t border-slate-900/[0.06] pt-5">
            <label htmlFor="mood-note" className="block text-sm font-semibold text-slate-900">
              Ghi chú <span className="font-normal text-slate-500">(không bắt buộc)</span>
            </label>
            <textarea
              id="mood-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Chuyện gì đang xảy ra hôm nay?"
              rows={4}
              className="mt-2 w-full resize-none rounded-2xl border-0 bg-slate-900/[0.04] px-4 py-3 text-base leading-relaxed text-slate-900 transition-colors placeholder:text-slate-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600"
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

      <section aria-label="Thống kê" className="grid grid-cols-2 gap-4">
        <Stat value={logs.length} label="ngày đã ghi" />
        <Stat value={streak} label="ngày liên tiếp" />
      </section>

      <section aria-labelledby="mood-history">
        <h2
          id="mood-history"
          className="mb-3 px-1 text-xl font-semibold text-slate-900 sm:text-2xl"
        >
          Những ngày đã qua
        </h2>

        {isLoading ? (
          <div className="cbt-surface px-6 py-8 text-center text-sm text-slate-600">Đang tải…</div>
        ) : isError ? (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 px-6 py-5 text-sm text-rose-900 ring-1 ring-rose-200"
          >
            Không tải được lịch sử. Thử lại nhé.
          </div>
        ) : logs.length === 0 ? (
          <div className="cbt-surface px-6 py-10 text-center">
            <p className="text-base font-medium text-slate-900">Chưa có ngày nào.</p>
            <p className="mt-1 text-sm text-slate-600">Bắt đầu bằng cách chọn cảm xúc hôm nay.</p>
          </div>
        ) : (
          <ol className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden" role="list">
            {logs.map((l) => {
              const mood = MOODS.find((m) => m.value === toMoodValue(l.mood))
              return (
                <li key={l.id} className="flex items-start gap-4 px-4 py-4 sm:px-5">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900/[0.05] text-2xl"
                    role="img"
                    aria-label={mood?.label ?? 'Bình thường'}
                  >
                    {mood?.emoji ?? '😐'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <span className="text-[15px] font-semibold text-slate-900">
                        {formatShortDate(l.loggedOn)}
                      </span>
                      <span className="text-xs text-slate-500">{formatFullDate(l.loggedOn)}</span>
                    </div>
                    <div className="text-sm text-slate-600">{mood?.label}</div>
                    {l.note && (
                      <p className="mt-1.5 text-[15px] leading-relaxed text-slate-700">{l.note}</p>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </div>
  )
}
