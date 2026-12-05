import { useId, useState } from 'react'

import { ClientPickerField } from './ClientPickerField'

import { Button } from '@/components/ui/button'
import { notify } from '@/components/ui/notify'
import { apiFetch } from '@/core/http/httpClient'

export function ScheduleAssistant({ onAccept }) {
  const id = useId()
  const [clientId, setClientId] = useState(null)
  const [request, setRequest] = useState('')
  const [draft, setDraft] = useState(null)
  const [pending, setPending] = useState(false)

  async function generate(event) {
    event.preventDefault()
    if (pending || !clientId || !request.trim()) return
    setPending(true)
    setDraft(null)
    try {
      const result = await apiFetch('/ai/schedule-draft', {
        method: 'POST',
        body: { clientId, request: request.trim() },
      })
      setDraft(result.draft)
    } catch (err) {
      notify.error(
        err?.message || 'Không tạo được đề xuất. Bạn vẫn có thể chọn giờ trực tiếp trên lịch.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <details className="rounded-xl border p-4">
      <summary className="cursor-pointer font-medium">Đề xuất lịch bằng tiếng Việt</summary>
      <form onSubmit={generate} className="mt-4 space-y-3" aria-busy={pending}>
        <fieldset disabled={pending} className="space-y-3">
          <ClientPickerField
            id={`${id}-client`}
            value={clientId}
            onChange={(client) => {
              setClientId(client?.id ?? null)
              setDraft(null)
            }}
          />
          <label htmlFor={`${id}-request`} className="block text-sm font-medium">
            Yêu cầu lịch bằng tiếng Việt
          </label>
          <textarea
            id={`${id}-request`}
            value={request}
            onChange={(event) => {
              setRequest(event.target.value)
              setDraft(null)
            }}
            maxLength={5000}
            rows={2}
            placeholder="Ví dụ: ngày 20/12/2026 lúc 9 giờ, trong 50 phút"
            className="w-full rounded-lg border p-3 text-sm"
          />
          <Button type="submit" disabled={pending || !clientId || !request.trim()}>
            {pending ? 'Đang tạo đề xuất…' : 'Tạo đề xuất lịch'}
          </Button>
        </fieldset>
      </form>
      {draft && (
        <div aria-live="polite" className="mt-3 space-y-3 text-sm">
          <p>
            {draft.title} · {new Date(draft.scheduledAt).toLocaleString('vi-VN')} ·{' '}
            {draft.durationMin} phút
          </p>
          <p>
            Đây là đề xuất chưa lưu. Kiểm tra thời gian, chương trình và xung đột trước khi xác
            nhận.
          </p>
          <Button type="button" variant="outline" onClick={() => onAccept(draft)}>
            Mở đề xuất để kiểm tra và lưu
          </Button>
        </div>
      )}
    </details>
  )
}
