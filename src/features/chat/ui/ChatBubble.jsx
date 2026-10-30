const TYPING_DELAYS = [0, 150, 300]

function Bubble({ tone, testId, children }) {
  const palette = {
    user: 'rounded-br-md bg-brand-600 text-white',
    ai: 'rounded-bl-md bg-slate-100 text-slate-900',
    warn: 'rounded-bl-md bg-amber-50 text-amber-900',
  }[tone]
  return (
    <div
      data-testid={testId}
      className={`inline-block max-w-full whitespace-pre-wrap rounded-3xl px-4 py-2.5 text-left text-base leading-snug ${palette}`}
    >
      {children}
    </div>
  )
}

function AnalysisMeta({ analysis }) {
  const items = [
    ['Cảm xúc', analysis.sentiment],
    ['Lệch lạc', analysis.distortions?.length ? analysis.distortions.join(', ') : ''],
    ['Gợi ý', analysis.suggestedFrameworks?.length ? analysis.suggestedFrameworks.join(', ') : ''],
  ].filter(([, value]) => value)

  if (items.length === 0) return null
  return (
    <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 px-2 text-xs text-slate-500">
      {items.map(([label, value]) => (
        <span key={label}>
          {label} <span className="text-slate-700">{value}</span>
        </span>
      ))}
    </p>
  )
}

/**
 * One chat message in the iOS Messages style: user bubbles on the right in the
 * brand colour, AI bubbles on the left in grey.
 *
 * States of an AI message: `pending` (waiting for the LLM), `failed` (no
 * reply), otherwise plain text with optional CBT analysis underneath.
 */
export function ChatBubble({ message }) {
  const { sender, text, analysis, pending, failed } = message
  const isUser = sender === 'user'

  return (
    <div role="listitem" className={`ed-msg flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
      <div className="max-w-[85%] sm:max-w-[75%]">
        {pending ? (
          <Bubble tone="ai" testId="ai-pending">
            <span className="inline-flex items-center gap-2">
              <span className="flex items-center gap-1" aria-hidden="true">
                {TYPING_DELAYS.map((delay) => (
                  <span
                    key={delay}
                    className="h-1.5 w-1.5 rounded-full bg-slate-400"
                    style={{ animation: `chat-dot 1.2s ease-in-out ${delay}ms infinite` }}
                  />
                ))}
              </span>
              <span className="text-slate-500">Đang phân tích…</span>
            </span>
          </Bubble>
        ) : failed ? (
          <Bubble tone="warn" testId="ai-failed">
            <span className="text-xs font-semibold text-amber-700">Chưa nhận phản hồi</span>
            <span className="mt-1 block">
              AI trợ lý hiện không khả dụng. Bạn có thể thử lại bằng cách gửi tin nhắn mới hoặc liên
              hệ tham vấn viên để được hỗ trợ trực tiếp.
            </span>
          </Bubble>
        ) : (
          <Bubble tone={isUser ? 'user' : 'ai'}>{text}</Bubble>
        )}

        {analysis && !isUser && !pending && !failed ? <AnalysisMeta analysis={analysis} /> : null}
      </div>
    </div>
  )
}
