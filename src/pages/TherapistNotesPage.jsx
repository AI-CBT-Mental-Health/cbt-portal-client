import { Card, CardContent, Textarea } from '@/components/ui'

/**
 * @file TherapistNotesPage — session notes.
 */
export function TherapistNotesPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Ghi chú phiên</h1>
      <Card>
        <CardContent className="space-y-3 p-5">
          <p className="text-sm text-[var(--color-muted)]">Ghi chú cho phiên với Nguyễn Văn A — 2026-10-06</p>
          <Textarea rows={10} placeholder="Nhập ghi chú..." />
        </CardContent>
      </Card>
    </div>
  )
}