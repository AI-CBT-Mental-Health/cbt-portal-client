import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'

export function AppointmentResponse({ appointment }) {
  const [action, setAction] = useState(null)
  const [reason, setReason] = useState('')
  const cache = useQueryClient()
  const response = useMutation({
    mutationFn: (body) =>
      apiFetch(`/schedule/sessions/${encodeURIComponent(appointment.id)}/respond`, {
        method: 'POST',
        body,
      }),
    onSuccess: async () => {
      setAction(null)
      setReason('')
      await Promise.all(
        ['schedule', 'dashboard', 'learning', 'learning-room', 'client-sessions'].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      )
    },
  })
  if (!['proposed', 'scheduled'].includes(appointment.status)) return null
  return (
    <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-medium">
        {appointment.status === 'proposed'
          ? 'Lịch hẹn đang chờ bạn xác nhận'
          : 'Bạn đã xác nhận lịch hẹn này'}
      </p>
      {action ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            response.mutate({ action, reason: reason.trim() })
          }}
          className="space-y-3"
        >
          <label className="block text-sm">
            {action === 'decline' ? 'Lý do từ chối' : 'Lý do hủy lịch'}{' '}
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
            <textarea
              required
              aria-required="true"
              maxLength={2000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="mt-2 block w-full rounded-lg border border-slate-300 p-3"
            />
          </label>
          <div className="flex gap-2">
            <Button disabled={response.isPending || !reason.trim()} type="submit">
              {response.isPending
                ? 'Đang gửi…'
                : action === 'decline'
                  ? 'Xác nhận từ chối'
                  : 'Xác nhận hủy lịch'}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={response.isPending}
              onClick={() => setAction(null)}
            >
              Quay lại
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {appointment.status === 'proposed' && (
            <Button
              disabled={response.isPending}
              onClick={() => response.mutate({ action: 'confirm' })}
            >
              Xác nhận lịch hẹn
            </Button>
          )}
          <Button
            variant="outline"
            disabled={response.isPending}
            onClick={() => setAction(appointment.status === 'proposed' ? 'decline' : 'cancel')}
          >
            {appointment.status === 'proposed' ? 'Từ chối lịch hẹn' : 'Hủy lịch hẹn'}
          </Button>
        </div>
      )}
      <p className="text-xs text-slate-500">
        Phản hồi được lưu lại và thông báo cho tham vấn viên.
      </p>
      {response.error && (
        <p role="alert" className="text-sm text-rose-700">
          {response.error.message}
        </p>
      )}
    </div>
  )
}
