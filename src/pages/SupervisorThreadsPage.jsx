import { useState } from 'react'
import { Save, StickyNote, Trash2 } from 'lucide-react'

import { Button, Card, CardContent, SectionHeading, Textarea } from '@/components/ui'
import { useToastStore } from '@/app/providers/toastStore'

/**
 * @file SupervisorThreadsPage — note-taking với localStorage + design soul.
 */
export function SupervisorThreadsPage() {
  const push = useToastStore((s) => s.push)
  const [notes, setNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('supervisor-thread-notes') || '[]')
    } catch {
      return []
    }
  })
  const [draft, setDraft] = useState('')

  const save = () => {
    if (!draft.trim()) return
    const entry = { id: Date.now(), text: draft, ts: new Date().toISOString() }
    const updated = [entry, ...notes]
    setNotes(updated)
    localStorage.setItem('supervisor-thread-notes', JSON.stringify(updated))
    setDraft('')
    push('success', 'Đã lưu ghi chú')
  }

  const remove = (id) => {
    const updated = notes.filter((n) => n.id !== id)
    setNotes(updated)
    localStorage.setItem('supervisor-thread-notes', JSON.stringify(updated))
  }

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Theo dõi</h6>
        <h4>Threads <em>giám sát</em></h4>
        <p>Ghi chú nhanh về các thread cần theo dõi — lưu trên trình duyệt (localStorage).</p>
      </div>

      <Card>
        <CardContent className="space-y-3 p-6">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <StickyNote className="h-4 w-4 text-brand-600" /> Ghi chú mới
          </label>
          <Textarea
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="VD: TVV #5 cần review note cho KH #12..."
          />
          <div className="flex justify-end">
            <Button variant="brand" onClick={save} disabled={!draft.trim()}>
              <Save className="h-4 w-4" /> Lưu
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-bold">Lịch sử ghi chú ({notes.length})</h2>
          {notes.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--color-muted)]">Chưa có ghi chú nào.</p>
          ) : (
            <div className="cbt-stagger mt-4 space-y-2">
              {notes.map((n) => (
                <Card key={n.id} className="border-[var(--color-border)]">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="flex-1 text-sm">{n.text}</p>
                      <Button variant="ghost" size="icon" onClick={() => remove(n.id)} aria-label="Xóa">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="mt-2 text-xs text-[var(--color-muted)]">
                      {new Date(n.ts).toLocaleString('vi-VN')}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
