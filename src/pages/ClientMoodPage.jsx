import { useState } from 'react'
import { Check, Save } from 'lucide-react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  SectionHeading,
  Textarea,
} from '@/components/ui'
import { useToastStore } from '@/app/providers/toastStore'

const MOODS = [
  { value: 1, label: 'Rất tệ', emoji: '😢', color: 'text-red-500' },
  { value: 2, label: 'Tệ', emoji: '😔', color: 'text-orange-500' },
  { value: 3, label: 'Bình thường', emoji: '😐', color: 'text-amber-500' },
  { value: 4, label: 'Tốt', emoji: '🙂', color: 'text-lime-500' },
  { value: 5, label: 'Rất tốt', emoji: '😄', color: 'text-emerald-500' },
]

/**
 * @file ClientMoodPage — mood log với design soul.
 */
export function ClientMoodPage() {
  const push = useToastStore((s) => s.push)
  const [logs, setLogs] = useState([
    { id: 1, date: '2026-10-02', mood: 3, note: 'Bình thường' },
    { id: 2, date: '2026-10-03', mood: 2, note: 'Hơi mệt' },
  ])
  const [today, setToday] = useState(null)
  const [note, setNote] = useState('')

  const save = () => {
    if (!today) return
    const entry = { id: Date.now(), date: new Date().toISOString().slice(0, 10), mood: today, note }
    setLogs((l) => [entry, ...l])
    setToday(null)
    setNote('')
    push('success', 'Đã ghi mood hôm nay')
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
              <Button variant="brand" onClick={save}>
                <Save className="h-4 w-4" /> Lưu mood
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-bold">Lịch sử</h2>
          {logs.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--color-muted)]">Chưa có ghi chép nào.</p>
          ) : (
            <div className="cbt-stagger mt-4 space-y-2">
              {logs.map((l) => {
                const mood = MOODS.find((m) => m.value === l.mood)
                return (
                  <div
                    key={l.id}
                    className="group flex items-center gap-3 rounded-lg border border-[var(--color-border)] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm"
                  >
                    <div className="text-2xl">{mood?.emoji}</div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold">{l.date}</div>
                      <div className="text-xs text-[var(--color-muted)]">{l.note}</div>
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
