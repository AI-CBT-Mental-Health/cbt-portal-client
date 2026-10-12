import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { Button, Textarea } from '@/components/ui'
import { useCreateMoodLog, useMoodLogs } from '@/features/clinical/data/useClinical'

/**
 * Mood scale 1-5 với emoji. BE lưu 0-10 (`MoodLog.mood`) nên hook
 * `useCreateMoodLog` quy đổi khi ghi và `toMoodValue` quy đổi khi đọc.
 * Giữ thang 1-5 ở UI vì 5 emoji dễ chọn hơn 11 mức — nhưng phải là con số
 * thống nhất khi ra khỏi DB, không thì bác sĩ đọc "mood 3/10" trong khi bệnh
 * nhân đã chọn mức trung bình.
 *
 * Design: editorial journal. User quay lại mỗi ngày — đây là ritual,
 * không phải task. Heading serif, typography ấm, history kiểu timeline.
 */
const MOODS = [
  { value: 1, label: 'Rất tệ',    emoji: '😢', accent: '#fca5a5' },
  { value: 2, label: 'Tệ',        emoji: '😔', accent: '#fdba74' },
  { value: 3, label: 'Bình thường', emoji: '😐', accent: '#fcd34d' },
  { value: 4, label: 'Tốt',      emoji: '🙂', accent: '#86efac' },
  { value: 5, label: 'Rất tốt',  emoji: '😄', accent: '#6ee7b7' },
]

/** 0-10 của BE → 1-5 của UI (làm tròn về mức gần nhất). */
function toMoodValue(raw) {
  const n = Number(raw)
  if (!Number.isFinite(n)) return 3
  return Math.min(5, Math.max(1, Math.round(n / 2) + 1))
}

/** `loggedOn` là cột DATE nên BE trả về `YYYY-MM-DD`. */
function formatShortDate(value) {
  if (!value) return ''
  const iso = String(value).slice(0, 10)
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  const now = new Date()
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
  if (iso === todayStr) return 'Hôm nay'
  if (iso === yesterdayStr) return 'Hôm qua'
  return `${d}/${m}/${y}`
}

/** Date đầy đủ cho tooltip / secondary line. */
function formatFullDate(value) {
  if (!value) return ''
  const iso = String(value).slice(0, 10)
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d} tháng ${m}, ${y}`
}

export function ClientMoodPage() {
  const push = useToastStore((s) => s.push)
  const { data, isLoading, isError } = useMoodLogs()
  const createMoodLog = useCreateMoodLog()
  const [today, setToday] = useState(null)
  const [note, setNote] = useState('')

  const logs = data?.moods || []

  /** Tính streak: đếm ngày liên tiếp tính từ hôm nay hoặc hôm qua. */
  const streak = (() => {
    let count = 0
    const todayDate = new Date()
    todayDate.setHours(0, 0, 0, 0)
    for (let i = 0; i < logs.length; i++) {
      const d = new Date(todayDate)
      d.setDate(d.getDate() - i)
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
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
    <div className="relative">
      {/* Shared CSS animations — dùng chung keyframe với intake + screening */}
      <style>{`
        @keyframes ed-rise {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ed-fade {
          from { opacity: 0; } to { opacity: 1; }
        }
        @keyframes ed-scale-in {
          from { opacity: 0; transform: scale(0.85); }
          to   { opacity: 1; transform: scale(1); }
        }
        @keyframes ed-pulse-ring {
          0%, 100% { opacity: 0.4; transform: scale(1); }
          50%       { opacity: 1; transform: scale(1.06); }
        }
        .ed-rise     { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade     { animation: ed-fade 0.6s ease-out both; }
        .ed-scale-in { animation: ed-scale-in 0.4s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .mood-ring   { animation: ed-pulse-ring 2s ease-in-out infinite; transform-origin: 50% 50%; }
        .ed-divider  { background: linear-gradient(to bottom, transparent 0, rgba(15,23,42,0.08) 12%, rgba(15,23,42,0.08) 88%, transparent 100%); }
      `}</style>

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        {/* ═══ CỘT TRÁI — editorial journal sidebar ═══ */}
        <aside className="lg:col-span-5">
          <div className="sticky top-8">
            <div className="ed-fade mb-8 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
              <span className="h-px w-6 bg-slate-400" />
              <span>Số 03 · Nhật ký</span>
            </div>

            <h1
              className="ed-rise text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)', animationDelay: '80ms' }}
            >
              Ghi lại
              <br />
              <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
                cảm xúc
              </em>{' '}
              hôm nay.
            </h1>

            <div
              className="ed-fade mt-8 space-y-1 text-sm leading-relaxed text-slate-600"
              style={{ animationDelay: '220ms' }}
            >
              <p>Năm phút mỗi ngày — ít hơn một ly cà phê.</p>
              <p>Giúp bạn nhận ra pattern và thấy mình đã đi xa.</p>
            </div>

            {/* Pull-quote */}
            <blockquote
              className="ed-rise mt-12 border-l-2 border-brand-600/60 pl-5"
              style={{ animationDelay: '340ms' }}
            >
              <p
                className="text-[20px] font-medium leading-snug text-slate-800"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Cảm xúc không phải đích đến — chúng là những điểm đánh dấu trên bản đồ.
              </p>
              <footer className="mt-3 text-xs uppercase tracking-[0.16em] text-slate-400">
                — Mood log
              </footer>
            </blockquote>

            {/* Stats: tổng ngày + streak */}
            <div
              className="ed-fade mt-12 grid grid-cols-2 gap-px border-y border-slate-200"
              style={{ animationDelay: '440ms' }}
            >
              <div className="py-4 pr-4">
                <div
                  className="text-3xl font-medium leading-none text-slate-900 tabular-nums"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {logs.length}
                </div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.16em] text-slate-400">
                  ngày đã ghi
                </div>
              </div>
              <div className="py-4 pl-4">
                <div
                  className="text-3xl font-medium leading-none text-slate-900 tabular-nums"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {streak}
                </div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.16em] text-slate-400">
                  ngày liên tiếp
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Vertical divider */}
        <div className="hidden lg:col-span-0 lg:block lg:w-px lg:self-stretch ed-divider" aria-hidden="true" />

        {/* ═══ CỘT PHẢI — today entry + history ═══ */}
        <main className="lg:col-span-6">
          {/* Mood entry — phần chính */}
          <section className="ed-rise">
            <div className="mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              <span className="text-slate-900">Hôm nay.</span> Cảm xúc
            </div>

            <h2
              className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Bạn cảm thấy
              <br />
              <em className="italic text-brand-700">thế nào hôm nay?</em>
            </h2>

            {/* Mood selector — horizontal row */}
            <div
              className="ed-fade mt-8 flex items-stretch justify-between gap-2"
              style={{ animationDelay: '120ms' }}
            >
              {MOODS.map((m) => {
                const selected = today === m.value
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setToday(selected ? null : m.value)}
                    className="group relative flex flex-1 flex-col items-center gap-2 py-3 transition"
                    aria-pressed={selected}
                  >
                    {selected && (
                      <span
                        className="mood-ring absolute inset-0 rounded-2xl border-2"
                        style={{ borderColor: m.accent }}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`relative text-3xl transition-all duration-200 ${
                        selected ? 'scale-110' : 'group-hover:scale-105'
                      }`}
                    >
                      {m.emoji}
                    </span>
                    <span
                      className={`relative text-[11px] font-medium leading-tight transition ${
                        selected
                          ? 'text-slate-900'
                          : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    >
                      {m.label}
                    </span>
                    <span
                      className={`relative mt-1 h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                        selected ? 'scale-150' : 'scale-0'
                      }`}
                      style={{ backgroundColor: m.accent }}
                      aria-hidden="true"
                    />
                  </button>
                )
              })}
            </div>

            {/* Note area — hiện khi đã chọn mood */}
            {today !== null && (
              <div className="ed-scale-in mt-6 border-t border-slate-200 pt-6">
                {/* Selected mood summary */}
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl" role="img" aria-label={MOODS[today - 1].label}>
                    {MOODS[today - 1].emoji}
                  </span>
                  <div>
                    <div
                      className="text-[18px] font-medium text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {MOODS[today - 1].label}
                    </div>
                    <div className="text-[12px] text-slate-400">
                      Hôm nay,{' '}
                      {new Date().toLocaleDateString('vi-VN', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                      })}
                    </div>
                  </div>
                </div>

                {/* Textarea — editorial underline style */}
                <div className="mt-5">
                  <label htmlFor="mood-note" className="mb-2 block text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                    Ghi chú — tuỳ chọn
                  </label>
                  <textarea
                    id="mood-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Chuyện gì đang xảy ra hôm nay?..."
                    rows={4}
                    className="w-full resize-none border-0 border-b-2 border-slate-200 bg-transparent px-0 py-3 text-[18px] leading-relaxed text-slate-900 placeholder:text-slate-300 focus:border-slate-900 focus:outline-none focus:ring-0"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  />
                </div>

                {/* Save row */}
                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-5">
                  <span className="text-[12px] text-slate-400">
                    {note.trim()
                      ? 'Có ghi chú — sẽ giúp tham vấn viên hiểu bạn hơn.'
                      : 'Bỏ trống vẫn lưu được.'}
                  </span>
                  <Button
                    variant="brand"
                    onClick={save}
                    disabled={createMoodLog.isPending}
                    className="shrink-0"
                  >
                    {createMoodLog.isPending ? 'Đang lưu…' : 'Lưu hôm nay'}
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* History timeline */}
          <section className="ed-rise mt-16 border-t border-slate-300 pt-8" style={{ animationDelay: '240ms' }}>
            <div className="mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              <span className="text-slate-900">Hôm khác.</span> Lịch sử
            </div>

            <h2
              className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Những ngày
              <br />
              <em className="italic text-brand-700">đã qua</em>.
            </h2>

            {isLoading ? (
              <p className="mt-6 text-sm text-slate-500">Đang tải…</p>
            ) : isError ? (
              <p className="mt-6 text-sm text-red-600">Không tải được. Thử lại nhé.</p>
            ) : logs.length === 0 ? (
              <div className="ed-fade mt-10 border-y border-slate-200 py-12 text-center">
                <p
                  className="text-[20px] font-medium text-slate-400"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Chưa có ngày nào.
                </p>
                <p className="mt-2 text-[13px] text-slate-400">
                  Bắt đầu bằng cách chọn cảm xúc hôm nay.
                </p>
              </div>
            ) : (
              <ol className="mt-6">
                {logs.map((l, i) => {
                  const value = toMoodValue(l.mood)
                  const mood = MOODS.find((m) => m.value === value)
                  return (
                    <li
                      key={l.id}
                      className="ed-rise group relative flex items-start gap-5 border-b border-slate-200 py-5 last:border-b-0"
                      style={{ animationDelay: `${i * 40}ms` }}
                    >
                      {/* Emoji dot */}
                      <span
                        className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center text-xl"
                        title={mood?.label}
                      >
                        {mood?.emoji || '😐'}
                      </span>

                      {/* Vertical timeline rule — chỉ giữa các item */}
                      {i < logs.length - 1 && (
                        <span
                          className="absolute left-[1.625rem] top-[2.25rem] h-5 w-px bg-slate-200"
                          aria-hidden="true"
                        />
                      )}

                      {/* Nội dung */}
                      <div className="flex-1">
                        <div className="flex items-baseline justify-between gap-4">
                          <div className="flex items-center gap-2">
                            <span
                              className="text-[15px] font-medium text-slate-900"
                              style={{ fontFamily: 'var(--font-serif)' }}
                            >
                              {formatShortDate(l.loggedOn)}
                            </span>
                            <span
                              className="inline-block h-1.5 w-1.5 rounded-full align-middle"
                              style={{ backgroundColor: mood?.accent || '#d1d5db' }}
                              aria-hidden="true"
                            />
                          </div>
                          <span className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
                            {formatFullDate(l.loggedOn)}
                          </span>
                        </div>
                        {l.note && (
                          <p
                            className="mt-2 text-[15px] leading-relaxed text-slate-600"
                            style={{ fontFamily: 'var(--font-serif)' }}
                          >
                            {l.note}
                          </p>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}
