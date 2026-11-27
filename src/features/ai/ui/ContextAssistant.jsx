import { useId, useState } from 'react'

import { Button } from '@/components/ui/button'
import { apiBaseUrl } from '@/core/config/env'
import { httpClient } from '@/core/http/httpClient'

const STATUS_MESSAGES = {
  disabled: 'Tính năng AI này hiện đang tắt. Bạn có thể tiếp tục thao tác bình thường.',
  insufficient_data: 'Chưa đủ dữ liệu để tạo gợi ý. Bạn có thể tiếp tục thao tác bình thường.',
  quota_exceeded: 'AI đã đạt hạn mức sử dụng. Bạn có thể tiếp tục thao tác bình thường.',
  stale: 'Dữ liệu đã thay đổi. Hãy tạo lại gợi ý từ dữ liệu mới.',
  unavailable: 'AI hiện chưa sẵn sàng. Bạn có thể tiếp tục thao tác bình thường.',
}

export function ContextAssistant(props) {
  const contextKey = JSON.stringify([
    props.capability,
    props.clientId,
    props.resourceId,
    props.sessionNumber,
    props.contextVersion,
  ])
  return <AssistantPanel key={contextKey} {...props} />
}

function AssistantPanel({
  capability,
  clientId,
  resourceId,
  sessionNumber,
  title = 'Hỗ trợ AI',
  onAccept,
  allowSharedText = false,
}) {
  const id = useId()
  const [question, setQuestion] = useState('')
  const [sharedText, setSharedText] = useState('')
  const [pending, setPending] = useState(false)
  const [response, setResponse] = useState(null)

  async function generate(event) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setResponse(null)
    try {
      const result = await httpClient.post(
        `${apiBaseUrl}/ai/assist`,
        {
          capability,
          clientId,
          resourceId,
          sessionNumber,
          question: question.trim() || undefined,
          sharedText: allowSharedText ? sharedText.trim() || undefined : undefined,
        },
        { timeout: 60_000 },
      )
      setResponse(result)
    } catch {
      setResponse({ status: 'unavailable', result: null })
    } finally {
      setPending(false)
    }
  }

  return (
    <section
      className="cbt-surface space-y-4 p-5"
      aria-labelledby={`${id}-title`}
      aria-busy={pending}
    >
      <h2 id={`${id}-title`} className="text-base font-semibold">
        {title}
      </h2>
      <p className="text-sm text-slate-600">
        Gợi ý dựa trên dữ liệu bạn được phép xem. Nội dung chuyên môn là bản nháp cần người phụ
        trách kiểm tra.
      </p>
      <form onSubmit={generate} className="space-y-3">
        <label htmlFor={`${id}-question`} className="block text-sm font-medium">
          Bạn muốn AI hỗ trợ gì? (không bắt buộc)
        </label>
        <textarea
          id={`${id}-question`}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={5000}
          rows={2}
          className="w-full rounded-lg border border-slate-300 p-3 text-sm"
        />
        {allowSharedText && (
          <>
            <label htmlFor={`${id}-shared`} className="block text-sm font-medium">
              Nội dung bạn chủ động chia sẻ với AI
            </label>
            <textarea
              id={`${id}-shared`}
              value={sharedText}
              onChange={(event) => setSharedText(event.target.value)}
              maxLength={20000}
              rows={4}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
            <p className="text-xs text-slate-600">
              Chỉ phần bạn nhập ở đây được gửi để hỗ trợ soạn nháp; kiểm tra thông tin riêng tư
              trước khi chia sẻ.
            </p>
          </>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? 'AI đang soạn…' : 'Tạo gợi ý AI'}
        </Button>
      </form>
      {response && response.status !== 'ready' && (
        <p role="status" className="text-sm text-slate-600">
          {STATUS_MESSAGES[response.status] || STATUS_MESSAGES.unavailable}
        </p>
      )}
      {response?.status === 'ready' && response.result && (
        <div className="space-y-3" aria-live="polite">
          <p className="whitespace-pre-wrap text-sm">{response.result.summary}</p>
          {response.result.suggestions?.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {response.result.suggestions.map((suggestion, index) => (
                <li key={index}>{suggestion}</li>
              ))}
            </ul>
          )}
          <ul className="space-y-1 text-xs text-slate-600">
            {response.sources
              ?.filter((source) => response.result.sourceIds.includes(source.id))
              .map((source) => (
                <li key={source.id}>
                  {source.href?.startsWith('/') && !source.href.startsWith('//') ? (
                    <a href={source.href} className="underline">
                      {source.label}
                    </a>
                  ) : (
                    source.label
                  )}
                  {source.updatedAt && (
                    <time dateTime={source.updatedAt}>
                      {' '}
                      · {new Date(source.updatedAt).toLocaleString('vi-VN')}
                    </time>
                  )}
                </li>
              ))}
          </ul>
          {onAccept && (
            <Button
              type="button"
              variant="outline"
              onClick={() => onAccept(response.result.summary)}
            >
              Đưa bản nháp vào trình soạn thảo
            </Button>
          )}
        </div>
      )}
    </section>
  )
}
