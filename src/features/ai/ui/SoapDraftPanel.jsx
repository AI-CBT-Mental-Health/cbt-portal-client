import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { apiFetch } from '@/core/http/httpClient'
import { useSchedule } from '@/features/schedule/data/useSchedule'

const FIELDS = [
  ['subjective', 'S — Lời kể của khách hàng'],
  ['objective', 'O — Quan sát'],
  ['assessment', 'A — Nhận định'],
  ['plan', 'P — Kế hoạch'],
]

export function SoapDraftPanel() {
  const { data } = useSchedule()
  const [sessionId, setSessionId] = useState('')
  const [transcript, setTranscript] = useState('')
  const [draft, setDraft] = useState(null)
  const [content, setContent] = useState(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [history, setHistory] = useState([])
  const queryClient = useQueryClient()
  const drafts = useQuery({
    queryKey: ['soap-drafts', sessionId],
    enabled: Boolean(sessionId),
    queryFn: () => apiFetch('ai/soap-drafts', { params: { sessionId } }),
  })

  function open(value) {
    setDraft(value)
    setContent(JSON.parse(value.content))
    setHistory([])
    setMessage('')
  }

  async function run(action) {
    setPending(true)
    setMessage('')
    try {
      const result =
        action === 'generate'
          ? await apiFetch('ai/soap-drafts', { method: 'POST', body: { sessionId, transcript } })
          : await apiFetch(`ai/soap-drafts/${draft.id}/${action}`, {
              method: 'POST',
              body: { version: draft.version, content },
            })
      open(result.draft)
      setMessage(action === 'approve' ? 'Đã duyệt và lưu ghi chú chính thức.' : 'Đã lưu bản nháp.')
      await queryClient.invalidateQueries({ queryKey: ['soap-drafts', sessionId] })
      await queryClient.invalidateQueries({ queryKey: ['schedule'] })
    } catch (error) {
      setMessage(error.message || 'Chưa thể xử lý. Nội dung đang chỉnh sửa vẫn được giữ lại.')
    } finally {
      setPending(false)
    }
  }

  async function loadHistory() {
    try {
      const result = await apiFetch(`ai/soap-drafts/${draft.id}/history`)
      setHistory(result.versions || [])
    } catch {
      setMessage('Chưa tải được lịch sử phiên bản.')
    }
  }

  return (
    <section className="space-y-4" aria-label="Bản nháp SOAP">
      <p>
        Chọn buổi trị liệu và nhập nội dung bạn chủ động chia sẻ. Kiểm tra bản nháp trước khi duyệt
        thành ghi chú chính thức.
      </p>
      <label className="block">
        Buổi trị liệu
        <select
          className="block w-full rounded border p-2"
          value={sessionId}
          onChange={(event) => {
            setSessionId(event.target.value)
            setDraft(null)
            setContent(null)
            setTranscript('')
            setHistory([])
            setMessage('')
          }}
          disabled={pending}
        >
          <option value="">Chọn buổi trị liệu</option>
          {(data?.sessions || [])
            .filter((session) => session.clientId)
            .map((session) => (
              <option key={session.id} value={session.id}>
                {session.title || 'Buổi trị liệu'} —{' '}
                {new Date(session.scheduledAt).toLocaleString('vi-VN')}
              </option>
            ))}
        </select>
      </label>
      {sessionId && (
        <>
          <label className="block">
            Nội dung buổi trị liệu chủ động chia sẻ với AI
            <textarea
              className="block w-full rounded border p-2"
              rows={5}
              maxLength={20000}
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              disabled={pending}
            />
          </label>
          <Button disabled={pending || !transcript.trim()} onClick={() => run('generate')}>
            Tạo bản nháp SOAP
          </Button>
          {drafts.isError && <p role="alert">Chưa tải được danh sách bản nháp.</p>}
          <ul>
            {(drafts.data?.drafts || []).map((item) => (
              <li key={item.id}>
                <button className="underline" disabled={pending} onClick={() => open(item)}>
                  Mở bản {item.version} — {item.status === 'approved' ? 'Đã duyệt' : 'Bản nháp'}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {draft && content && (
        <div className="space-y-3">
          <p>
            Phiên bản {draft.version} · {draft.status === 'approved' ? 'Đã duyệt' : 'Chưa duyệt'}
          </p>
          {FIELDS.map(([key, label]) => (
            <label key={key} className="block">
              {label}
              <textarea
                className="block w-full rounded border p-2"
                rows={3}
                value={content[key]}
                disabled={pending || draft.status === 'approved'}
                onChange={(event) => setContent({ ...content, [key]: event.target.value })}
              />
            </label>
          ))}
          <label className="block">
            Bài tập gợi ý (mỗi dòng một bài)
            <textarea
              className="block w-full rounded border p-2"
              value={content.homeworkSuggestions.join('\n')}
              disabled={pending || draft.status === 'approved'}
              onChange={(event) =>
                setContent({
                  ...content,
                  homeworkSuggestions: event.target.value.split('\n').filter(Boolean),
                })
              }
            />
          </label>
          {draft.status !== 'approved' && (
            <div className="flex gap-3">
              <Button disabled={pending} onClick={() => run('save')}>
                Lưu bản nháp
              </Button>
              <Button disabled={pending} onClick={() => run('approve')}>
                Duyệt và lưu ghi chú chính thức
              </Button>
            </div>
          )}
          <Button variant="outline" disabled={pending} onClick={loadHistory}>
            Xem lịch sử phiên bản
          </Button>
          <ul>
            {history.map((item) => (
              <li key={item.id}>
                Phiên bản {item.version} · {item.status} ·{' '}
                {new Date(item.createdAt).toLocaleString('vi-VN')}
              </li>
            ))}
          </ul>
        </div>
      )}
      {pending && <p role="status">Đang xử lý…</p>}
      {message && <p role="status">{message}</p>}
    </section>
  )
}
