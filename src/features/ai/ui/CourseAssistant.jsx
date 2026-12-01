import { Send, Sparkles, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { apiBaseUrl } from '@/core/config/env'
import { httpClient } from '@/core/http/httpClient'
import './course-assistant.css'

const AssistantContext = createContext(null)
const VISIBILITY_KEY = 'mind:course-assistant:visibility'

function initialVisibility(autoOpen) {
  try {
    return autoOpen && localStorage.getItem(VISIBILITY_KEY) !== 'closed'
  } catch {
    // Storage may be blocked; keep the drawer usable for this visit.
    return autoOpen
  }
}
const STATUS = {
  disabled: 'Trợ lý AI hiện đang tắt.',
  insufficient_data: 'Chưa có đủ nội dung để trả lời câu hỏi này.',
  quota_exceeded: 'AI đã đạt hạn mức sử dụng. Vui lòng thử lại sau.',
  stale: 'Nội dung đã thay đổi. Hãy gửi lại câu hỏi.',
  unavailable: 'Chưa kết nối được trợ lý AI. Bạn có thể gửi lại câu hỏi.',
}

export function CourseAssistantProvider({ role, children }) {
  const { pathname, search } = useLocation()
  const courseId =
    pathname.match(/\/courses\/([^/]+)/)?.[1] ||
    (/\/courses$/.test(pathname)
      ? new URLSearchParams(search).get('courseId') || undefined
      : undefined)
  const clientId = role === 'admin' ? undefined : pathname.match(/\/clients\/([^/]+)/)?.[1]
  const number = Number(new URLSearchParams(search).get('sessionNumber'))
  const sessionNumber = Number.isInteger(number) && number > 0 ? number : undefined
  const capability = courseId
    ? sessionNumber
      ? 'lesson'
      : 'course'
    : ['supervisor', 'admin'].includes(role)
      ? 'operations'
      : 'overview'
  const context = { capability, resourceId: courseId, sessionNumber, clientId }
  const contextKey = JSON.stringify([role, courseId, clientId])
  return (
    <AssistantSession key={contextKey} context={context} autoOpen={!!courseId}>
      {children}
    </AssistantSession>
  )
}

function AssistantSession({ context, autoOpen, children }) {
  const [open, updateOpen] = useState(() => initialVisibility(autoOpen))
  const setOpen = useCallback((nextOpen) => {
    updateOpen(nextOpen)
    try {
      localStorage.setItem(VISIBILITY_KEY, nextOpen ? 'open' : 'closed')
    } catch {
      // The current drawer state still works when persistence is unavailable.
    }
  }, [])
  const page = useRef(null)
  const close = useCallback(() => setOpen(false), [setOpen])
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1399px)')
    const sync = () => {
      if (page.current) page.current.inert = open && media.matches
    }
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [open])
  return (
    <AssistantContext.Provider value={{ open, setOpen }}>
      <div className={`course-assistant-shell ${open ? 'has-assistant' : ''}`}>
        <div ref={page} className="course-assistant-page">
          {children}
        </div>
        <AssistantChat context={context} open={open} onClose={close} />
      </div>
    </AssistantContext.Provider>
  )
}

export function AssistantTrigger() {
  const assistant = useContext(AssistantContext)
  if (!assistant) return null
  return (
    <button
      type="button"
      className="care-icon-link text-brand-700"
      data-testid="two-panel-chat-trigger"
      aria-label={assistant.open ? 'Thu gọn trợ lý AI' : 'Mở trợ lý AI'}
      aria-expanded={assistant.open}
      aria-controls="course-ai-chat"
      onClick={() => assistant.setOpen(!assistant.open)}
    >
      <Sparkles size={22} aria-hidden="true" />
    </button>
  )
}

function AssistantChat({ context, open, onClose }) {
  const [question, setQuestion] = useState('')
  const [turns, setTurns] = useState([])
  const [pending, setPending] = useState(false)
  const request = useRef(null)
  const end = useRef(null)
  const input = useRef(null)
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: 'nearest' })
  }, [turns, pending])
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement
    input.current?.focus({ preventScroll: true })
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'Tab' && window.matchMedia('(max-width: 1399px)').matches) {
        const controls = Array.from(
          document.querySelectorAll(
            '#course-ai-chat button:not(:disabled), #course-ai-chat textarea, #course-ai-chat a[href]',
          ),
        )
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      previous?.focus?.({ preventScroll: true })
    }
  }, [open, onClose])

  async function send(event, suggestion) {
    event?.preventDefault()
    const text = (suggestion || question).trim()
    if (!text || pending) return
    const controller = new AbortController()
    request.current = controller
    setQuestion('')
    setPending(true)
    setTurns((previous) => [...previous, { question: text }])
    try {
      const response = await httpClient.post(
        `${apiBaseUrl}/ai/assist`,
        { ...context, question: text },
        { timeout: 60_000, signal: controller.signal },
      )
      if (!controller.signal.aborted)
        setTurns((previous) =>
          previous.map((turn, index) =>
            index === previous.length - 1 ? { ...turn, response } : turn,
          ),
        )
    } catch {
      if (!controller.signal.aborted)
        setTurns((previous) =>
          previous.map((turn, index) =>
            index === previous.length - 1 ? { ...turn, response: { status: 'unavailable' } } : turn,
          ),
        )
    } finally {
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <aside
      id="course-ai-chat"
      aria-label="Khung trò chuyện trợ lý AI"
      className="course-ai-chat"
      hidden={!open}
    >
      <header className="flex items-center justify-between border-b border-slate-200 p-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <Sparkles size={19} className="text-brand-700" /> Trợ lý MIND
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng trợ lý AI"
          className="care-icon-link"
        >
          <X size={20} />
        </button>
      </header>
      <div
        className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4"
        role="log"
        aria-live="polite"
        aria-busy={pending}
      >
        <div className="rounded-xl bg-brand-50 p-4 text-sm leading-relaxed text-slate-700">
          <p className="font-semibold text-brand-800">Đồng hành cùng chương trình của bạn</p>
          <p className="mt-2">
            Hỏi về nội dung, mục tiêu hoặc cách thực hành từng buổi. Gợi ý chuyên môn cần được trao
            đổi với người phụ trách.
          </p>
        </div>
        {!turns.length && (
          <div className="space-y-2">
            <h3 className="py-2 text-sm font-semibold">Bạn muốn tìm hiểu điều gì?</h3>
            {[
              'Chương trình này có những mục tiêu gì?',
              'Giải thích nội dung chính một cách dễ hiểu',
              'Tôi nên chuẩn bị gì trước buổi học?',
            ].map((text) => (
              <button
                key={text}
                type="button"
                className="w-full rounded-lg border border-slate-200 p-3 text-left text-sm hover:bg-slate-50"
                onClick={() => send(null, text)}
              >
                {text}
              </button>
            ))}
          </div>
        )}
        {turns.map((turn, index) => (
          <div key={index} className="space-y-3 text-sm leading-relaxed">
            <p className="ml-6 whitespace-pre-wrap rounded-xl bg-slate-100 px-4 py-3">
              {turn.question}
            </p>
            {turn.response && (
              <div className="space-y-3">
                <p className="whitespace-pre-wrap">
                  {turn.response.status === 'ready'
                    ? turn.response.result?.summary
                    : STATUS[turn.response.status] || STATUS.unavailable}
                </p>
                {turn.response.result?.suggestions?.length > 0 && (
                  <ul className="list-disc space-y-1 pl-5">
                    {turn.response.result.suggestions.map((text, i) => (
                      <li key={i}>{text}</li>
                    ))}
                  </ul>
                )}
                {turn.response.sources
                  ?.filter((source) => turn.response.result?.sourceIds?.includes(source.id))
                  .map((source) => (
                    <p key={source.id} className="text-xs text-slate-500">
                      {source.href?.startsWith('/') && !source.href.startsWith('//') ? (
                        <a href={source.href} className="underline">
                          {source.label}
                        </a>
                      ) : (
                        source.label
                      )}
                    </p>
                  ))}
              </div>
            )}
          </div>
        ))}
        {pending && (
          <p role="status" className="text-sm text-slate-500">
            AI đang trả lời…
          </p>
        )}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="space-y-2 border-t border-slate-200 p-4">
        <label htmlFor="course-ai-question" className="sr-only">
          Câu hỏi cho trợ lý AI
        </label>
        <div className="flex items-end gap-2 rounded-xl border border-slate-300 p-2 focus-within:ring-2 focus-within:ring-brand-600">
          <textarea
            ref={input}
            id="course-ai-question"
            rows={2}
            maxLength={5000}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Hỏi bất cứ điều gì về chương trình…"
            className="min-w-0 flex-1 resize-none bg-transparent p-1 text-sm outline-none"
          />
          <button
            type="submit"
            disabled={pending || !question.trim()}
            aria-label="Gửi câu hỏi"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-white disabled:opacity-40"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">
          AI có thể mắc lỗi. Hãy kiểm tra thông tin trước khi áp dụng.
        </p>
      </form>
    </aside>
  )
}
