import { Save, StickyNote, User as UserIcon } from 'lucide-react'

import { Button, Card, CardContent, DecorativeBlob, SectionHeading, Textarea } from '@/components/ui'

/**
 * @file TherapistNotesPage — session notes editor.
 */
export function TherapistNotesPage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Hồ sơ</h6>
        <h4>Ghi chú <em>phiên</em></h4>
        <p>Ghi chú chỉ dành cho tham vấn viên — bảo mật theo quy định hành nghề.</p>
      </div>

      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center gap-3 rounded-lg bg-brand-50 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand">
              <UserIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold">Nguyễn Văn A</div>
              <div className="text-xs text-[var(--color-muted)]">Phiên #5 · 2026-10-06</div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <StickyNote className="h-4 w-4 text-brand-600" /> Ghi chú phiên
            </label>
            <Textarea rows={12} placeholder="- Tâm trạng ban đầu&#10;- Vấn đề chính được thảo luận&#10;- Bài tập CBT đã giao&#10;- Kế hoạch buổi sau..." />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline">Lưu nháp</Button>
            <Button variant="brand">
              <Save className="h-4 w-4" /> Lưu ghi chú
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
