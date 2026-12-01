import { Send, Sparkles, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { apiBaseUrl } from '@/core/config/env'
import { httpClient } from '@/core/http/httpClient'
import { useAuthStore } from '@/stores/authStore'
import './course-assistant.css'

const ROLE_COPY = {
  client: {
    title: 'Đồng hành cùng bạn',
    description:
      'Chia sẻ cảm xúc, khoảnh khắc trong ngày hoặc hỏi cách học, xem lịch và nộp bài. Bạn có thể nhờ trợ lý soạn nội dung để trao đổi với người phụ trách.',
    suggestions: [
      'Hôm nay tôi muốn chia sẻ cảm xúc của mình',
      'Tôi nên chuẩn bị gì trước buổi học?',
      'Hướng dẫn tôi nộp bài tập',
    ],
    placeholder: 'Chia sẻ cảm xúc hoặc hỏi cách sử dụng…',
  },
  therapist: {
    title: 'Hỗ trợ công việc tham vấn',
    description:
      'Hỏi cách quản lý khách hàng được phân công, chuẩn bị buổi học, giao và chấm bài, theo dõi tiến trình. Nội dung chuyên môn cần bạn kiểm tra trước khi dùng.',
    suggestions: [
      'Hướng dẫn tôi giao và chấm bài',
      'Tôi nên chuẩn bị gì cho buổi tham vấn?',
      'Làm sao theo dõi tiến trình khách hàng?',
    ],
    placeholder: 'Hỏi về công việc tham vấn…',
  },
  supervisor: {
    title: 'Hỗ trợ giám sát và điều phối',
    description:
      'Hỏi về điều phối, rà soát nguy cơ, điều tra sự cố và bảo mật trong phạm vi giám sát được cấp.',
    suggestions: [
      'Tôi nên rà soát cảnh báo như thế nào?',
      'Hướng dẫn điều phối yêu cầu tham vấn',
      'Cách xác minh một sự cố bảo mật?',
    ],
    placeholder: 'Hỏi về giám sát, điều phối hoặc sự cố…',
  },
  admin: {
    title: 'Hỗ trợ vận hành hệ thống',
    description:
      'Hỏi về quản trị nội dung, nhật ký hoạt động, điều tra sự cố và bảo mật. Trợ lý không truy cập hồ sơ lâm sàng cá nhân.',
    suggestions: [
      'Hướng dẫn tôi kiểm tra nhật ký hoạt động',
      'Tôi nên xác minh một sự cố bảo mật thế nào?',
      'Hướng dẫn quản lý nội dung chương trình',
    ],
    placeholder: 'Hỏi về vận hành hoặc bảo mật…',
  },
}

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
  const accountId = useAuthStore((state) => state.user?.id)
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
  const contextKey = JSON.stringify([accountId, role, courseId, clientId, sessionNumber])
  return (
    <AssistantSession key={contextKey} role={role} context={context} autoOpen={!!courseId}>
      {children}
    </AssistantSession>
  )
}

function AssistantSession({ role, context, autoOpen, children }) {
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
        <AssistantChat role={role} context={context} open={open} onClose={close} />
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

function AssistantChat({ role, context, open, onClose }) {
  const copy = ROLE_COPY[role] || ROLE_COPY.client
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
          <p className="font-semibold text-brand-800">{copy.title}</p>
          <p className="mt-2">{copy.description}</p>
        </div>
        {!turns.length && (
          <div className="space-y-2">
            <h3 className="py-2 text-sm font-semibold">Bạn muốn tìm hiểu điều gì?</h3>
            {copy.suggestions.map((text) => (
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
            placeholder={copy.placeholder}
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
