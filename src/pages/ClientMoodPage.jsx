import { useState } from 'react'
import { Check, Save } from 'lucide-react'

import { useToastStore } from '@/app/providers/toastStore'
import { Badge, Button, Card, CardContent, SectionHeading, Textarea } from '@/components/ui'
import { useCreateMoodLog, useMoodLogs } from '@/features/clinical/data/useClinical'

/**
 * Thang 5 mặt cảm xúc của form. BE lưu thang 0-10 (`MoodLog.mood`) nên hook
 * `useCreateMoodLog` quy đổi khi ghi và `toMoodValue` quy đổi khi đọc lại.
 * Giữ thang 1-5 ở UI vì 5 emoji dễ chọn hơn 11 mức — nhưng phải là con số
 * thống nhất khi ra khỏi DB, không thì bác sĩ đọc "mood 3/10" trong khi bệnh
 * nhân đã chọn mức trung bình.
 */
const MOODS = [
  { value: 1, label: 'Rất tệ', emoji: '😢', color: 'text-red-500' },
  { value: 2, label: 'Tệ', emoji: '😔', color: 'text-orange-500' },
  { value: 3, label: 'Bình thường', emoji: '😐', color: 'text-amber-500' },
  { value: 4, label: 'Tốt', emoji: '🙂', color: 'text-lime-500' },
  { value: 5, label: 'Rất tốt', emoji: '😄', color: 'text-emerald-500' },
]

/** Thang 0-10 của BE → thang 1-5 của UI (làm tròn về mức gần nhất). */
function toMoodValue(raw) {
  const n = Number(raw)
  if (!Number.isFinite(n)) return 3
  return Math.min(5, Math.max(1, Math.round(n / 2) + 1))
}

/** `loggedOn` là cột DATE nên BE trả về chuỗi `YYYY-MM-DD` (không có giờ). */
function formatLoggedOn(value) {
  if (!value) return ''
  const iso = String(value).slice(0, 10)
  const [y, m, d] = iso.split('-')
  return y && m && d ? `${d}/${m}/${y}` : iso
}

/**
 * @file ClientMoodPage — mood log với design soul.
 *
 * Trước đây 2 dòng dữ liệu mẫu nằm cứng trong `useState` và mỗi lần lưu chỉ
 * thêm vào RAM — bệnh nhân tải lại trang là mất sạch, tham vấn viên không bao
 * giờ thấy mood trend. Nay đọc/ghi `GET|POST /clients/:id/mood-logs`.
 */
export function ClientMoodPage() {
  const push = useToastStore((s) => s.push)
  const { data, isLoading, isError } = useMoodLogs()
  const createMoodLog = useCreateMoodLog()
  const [today, setToday] = useState(null)
  const [note, setNote] = useState('')

  const logs = data?.moods || []

  const save = async () => {
    if (!today) return
    try {
      await createMoodLog.mutateAsync({ mood: today, note: note.trim() || undefined })
      setToday(null)
      setNote('')
      push('success', 'Đã ghi mood hôm nay')
    } catch (err) {
      push('error', err?.message || 'Không lưu được mood. Vui lòng thử lại.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Theo dõi</h6>
        <h4>Mood <em>log</em></h4>
        <p>Ghi lại cảm xúc mỗi ngày để nhận ra pattern và tiến triển của bạn.</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-bold">Hôm nay bạn cảm thấy thế nào?</h2>
          <div className="cbt-stagger mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {MOODS.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setToday(m.value)}
                aria-pressed={today === m.value}
                className={`group relative flex flex-col items-center gap-2 rounded-[var(--radius-card)] border-2 p-4 transition-all duration-200 ${
                  today === m.value
                    ? 'border-brand-500 bg-brand-50 shadow-glow-brand'
                    : 'border-[var(--color-border)] bg-white hover:-translate-y-1 hover:border-brand-300 hover:shadow-md'
                }`}
              >
                {today === m.value && (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
                <div className="text-4xl transition-transform duration-200 group-hover:scale-110">{m.emoji}</div>
                <div className="text-sm font-semibold">{m.label}</div>
              </button>
            ))}
          </div>
          {today && (
            <div className="mt-5 space-y-2 animate-fade-in-up">
              <label htmlFor="mood-note" className="text-sm font-semibold">Ghi chú (tuỳ chọn)</label>
              <Textarea
                id="mood-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Chuyện gì đang xảy ra hôm nay?..."
                rows={3}
              />
              <Button variant="brand" onClick={save} disabled={createMoodLog.isPending}>
                <Save className="h-4 w-4" />
                {createMoodLog.isPending ? 'Đang lưu…' : 'Lưu mood'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-bold">Lịch sử</h2>
          {isLoading ? (
            <p className="mt-4 text-sm text-[var(--color-muted)]">Đang tải lịch sử mood…</p>
          ) : isError ? (
            <p className="mt-4 text-sm text-red-600">
              Không tải được lịch sử mood. Vui lòng tải lại trang.
            </p>
          ) : logs.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--color-muted)]">Chưa có ghi chép nào.</p>
          ) : (
            <div className="cbt-stagger mt-4 space-y-2">
              {logs.map((l) => {
                const value = toMoodValue(l.mood)
                const mood = MOODS.find((m) => m.value === value)
                return (
                  <div
                    key={l.id}
                    className="group flex items-center gap-3 rounded-lg border border-[var(--color-border)] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm"
                  >
                    <div className="text-2xl">{mood?.emoji}</div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold">{formatLoggedOn(l.loggedOn)}</div>
                      {l.note && (
                        <div className="text-xs text-[var(--color-muted)]">{l.note}</div>
                      )}
                    </div>
                    <Badge variant="brand">{mood?.label}</Badge>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
