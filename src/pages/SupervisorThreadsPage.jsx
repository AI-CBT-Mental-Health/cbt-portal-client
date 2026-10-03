import { useState } from 'react'

import { Button, Card, CardContent, Textarea } from '@/components/ui'

/**
 * @file SupervisorThreadsPage — note-taking với localStorage.
 */
export function SupervisorThreadsPage() {
  const [notes, setNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('supervisor-thread-notes') || '[]')
    } catch { return [] }
  })
  const [draft, setDraft] = useState('')

  const save = () => {
    if (!draft.trim()) return
    const entry = { id: Date.now(), text: draft, ts: new Date().toISOString() }
    const updated = [entry, ...notes]
    setNotes(updated)
    localStorage.setItem('supervisor-thread-notes', JSON.stringify(updated))
    setDraft('')
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Threads giám sát</h1>
      <Card>
        <CardContent className="space-y-3 p-5">
          <Textarea rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ghi chú mới..." />
          <Button variant="brand" onClick={save}>Lưu</Button>
        </CardContent>
      </Card>
      <div className="space-y-2">
        {notes.map((n) => (
          <Card key={n.id}>
            <CardContent className="p-4">
              <div className="text-sm text-[var(--color-muted)]">{new Date(n.ts).toLocaleString('vi-VN')}</div>
              <p className="mt-1">{n.text}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}