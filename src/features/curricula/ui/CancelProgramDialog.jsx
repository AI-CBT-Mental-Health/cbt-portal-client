import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Textarea,
  Label,
} from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'

export function CancelProgramDialog({ program, onClose }) {
  const [reason, setReason] = useState('')
  const cache = useQueryClient()
  const cancel = useMutation({
    mutationFn: () =>
      apiFetch(`/curricula/enrollments/${encodeURIComponent(program.enrollment.id)}/cancel`, {
        method: 'POST',
        body: { reason: reason.trim() },
      }),
    onSuccess: async () => {
      await Promise.all(
        ['learning', 'schedule', 'sessions', 'chat', 'chat-system-events', 'enrollments'].map(
          (key) => cache.invalidateQueries({ queryKey: [key] }),
        ),
      )
      onClose()
    },
  })
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !cancel.isPending) onClose()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hủy chương trình</DialogTitle>
          <DialogDescription>
            Hủy “{program.curriculum.title}” và các lịch hẹn chưa bắt đầu. Phiên đang diễn ra và
            lịch sử được giữ lại. Tham vấn viên được thông báo; giám sát viên có thể đọc lý do.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (reason.trim() && !cancel.isPending) cancel.mutate()
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="program-cancellation-reason" required>
              Lý do hủy
            </Label>
            <Textarea
              id="program-cancellation-reason"
              required
              maxLength={2000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={cancel.isPending}
              placeholder="Chia sẻ lý do bạn muốn dừng chương trình"
            />
            <p className="text-right text-xs tabular-nums text-slate-500">{reason.length}/2000</p>
          </div>
          {cancel.error && (
            <p role="alert" className="text-sm text-rose-700">
              {cancel.error.message}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={cancel.isPending} onClick={onClose}>
              Tiếp tục học
            </Button>
            <Button type="submit" disabled={!reason.trim() || cancel.isPending}>
              {cancel.isPending ? 'Đang hủy…' : 'Xác nhận hủy chương trình'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
