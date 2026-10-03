import { useState } from 'react'

import { Badge, Button, Card, CardContent } from '@/components/ui'
import { useToastStore } from '@/app/providers/toastStore'

const MOODS = [
  { value: 1, label: 'Rất tệ', emoji: '😢', color: '#ef4444' },
  { value: 2, label: 'Tệ', emoji: '😔', color: '#f97316' },
  { value: 3, label: 'Bình thường', emoji: '😐', color: '#eab308' },
  { value: 4, label: 'Tốt', emoji: '🙂', color: '#84cc16' },
  { value: 5, label: 'Rất tốt', emoji: '😄', color: '#10b981' },
]

/**
 * @file ClientMoodPage — mood log grid.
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
      <h1 className="text-2xl font-bold">Mood log</h1>

      <Card>
        <CardContent className="p-5">
          <h2 className="text-lg font-semibold">Hôm nay bạn cảm thấy thế nào?</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {MOODS.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setToday(m.value)}
                className={
                  'flex flex-col items-center gap-1 rounded-lg border p-3 transition-colors ' +
                  (today === m.value
                    ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-50)]'
                    : 'border-[var(--color-border)] hover:bg-[var(--color-surface-2)]')
                }
              >
                <div className="text-3xl">{m.emoji}</div>
                <div className="text-xs font-medium">{m.label}</div>
              </button>
            ))}
          </div>
          {today && (
            <div className="mt-4 space-y-2">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú (tuỳ chọn)..."
                className="w-full rounded-md border border-[var(--color-border)] p-2 text-sm"
                rows={2}
              />
              <Button variant="brand" onClick={save}>
                Lưu
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <h2 className="text-lg font-semibold">Lịch sử</h2>
          <div className="mt-4 space-y-2">
            {logs.length === 0 ? (
              <p className="text-sm text-[var(--color-muted)]">Chưa có ghi chép nào.</p>
            ) : (
              logs.map((l) => {
                const mood = MOODS.find((m) => m.value === l.mood)
                return (
                  <div key={l.id} className="flex items-center gap-3 rounded-md border border-[var(--color-border)] p-3">
                    <div className="text-2xl">{mood?.emoji}</div>
                    <div className="flex-1">
                      <div className="text-sm font-medium">{l.date}</div>
                      <div className="text-xs text-[var(--color-muted)]">{l.note}</div>
                    </div>
                    <Badge variant="brand">{mood?.label}</Badge>
                  </div>
                )
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}