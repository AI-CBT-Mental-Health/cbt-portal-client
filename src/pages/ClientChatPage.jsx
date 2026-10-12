import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui'
import { analyzeChatMessage } from '@/features/chat/domain/analyzer'
import { detectCrisis, formatHotlineMessage } from '@/features/chat/domain/crisisDetector'
import { useDetectCrisis } from '@/features/clinical/data/useClinical'
import { useCrisisResources } from '@/features/crisis/data/useCrisisResources'
import { useAiChatAnalyze, useAiCrisisDetect } from '@/features/ai/data/useAi'
import { useChatThreads, useCreateThread } from '@/features/chat/data/useChatSocket'
import { useClientDashboard } from '@/features/dashboard/data/useDashboard'

/**
 * @file ClientChatPage — chat với AI analyzer + realtime crisis detection.
 *
 * Design: editorial chat — header serif, messages trên layout fixed-height
 * scroll area, input dưới cùng dạng editorial (chỉ border-underline).
 * Hotline banner: editorial blockquote với số ấn tượng.
 */
export function ClientChatPage() {
  const [messages, setMessages] = useState([
    { id: 1, sender: 'ai', text: 'Chào bạn! Mình ở đây để lắng nghe. Bạn muốn chia sẻ điều gì hôm nay?' },
  ])
  const [input, setInput] = useState('')
  const { data: crisisData } = useCrisisResources()
  const detectCrisisMutation = useDetectCrisis()
  const aiCrisisMutation = useAiCrisisDetect()
  const aiChatMutation = useAiChatAnalyze()

  const navigate = useNavigate()
  const { data: dashboardData } = useClientDashboard()
  const { data: chatData } = useChatThreads()
  const createThread = useCreateThread()
  const myThread = (chatData?.threads || [])[0] || null
  const openCounselorChat = () => {
    if (myThread) return navigate(`/client/chat/${myThread.id}`)
    if (dashboardData?.counselor?.id) {
      createThread.mutate(
        { counselorId: dashboardData.counselor.id },
        { onSuccess: (t) => navigate(`/client/chat/${t.id}`) },
      )
    }
  }

  const scrollRef = useRef(null)
  // Auto-scroll xuống message mới nhất
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const send = () => {
    if (!input.trim()) return
    const text = input.trim()
    const crisis = detectCrisis(text, { hotlines: crisisData?.hotlines, location: '' })
    const analysis = analyzeChatMessage(text)
    const userMsg = { id: Date.now(), sender: 'user', text }
    const aiMsg = { id: Date.now() + 1, sender: 'ai', text: analysis.aiReply, analysis, crisis }
    setMessages((m) => [...m, userMsg, aiMsg])
    setInput('')

    detectCrisisMutation.mutate(
      { text },
      {
        onSuccess: (serverResult) => {
          if (!serverResult) return
          setMessages((m) =>
            m.map((msg) =>
              msg.id === aiMsg.id ? { ...msg, crisis: serverResult } : msg,
            ),
          )
        },
      },
    )

    aiCrisisMutation.mutate(
      { text },
      {
        onSuccess: (aiResult) => {
          if (!aiResult) return
          const aiSevRank = { none: 0, low: 1, medium: 2, high: 3 }
          const current = aiMsg.crisis?.severity ?? 'none'
          if ((aiSevRank[aiResult.severity] ?? 0) > (aiSevRank[current] ?? 0)) {
            setMessages((m) =>
              m.map((msg) =>
                msg.id === aiMsg.id
                  ? {
                      ...msg,
                      crisis: {
                        ...msg.crisis,
                        severity: aiResult.severity,
                        flaggedTerms: aiResult.flaggedTerms,
                        recommendation: aiResult.recommendation,
                        hardBlock: aiResult.severity === 'high',
                      },
                    }
                  : msg,
              ),
            )
          }
        },
      },
    )

    aiChatMutation.mutate(
      {
        text,
        history: messages
          .slice(-5)
          .map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text })),
      },
      {
        onSuccess: (aiResult) => {
          if (!aiResult?.empathicReply) return
          setMessages((m) =>
            m.map((msg) =>
              msg.id === aiMsg.id
                ? {
                    ...msg,
                    text: aiResult.empathicReply,
                    analysis: {
                      ...msg.analysis,
                      distortions: Array.from(
                        new Set([...(msg.analysis?.distortions ?? []), ...(aiResult.distortions ?? [])]),
                      ),
                      suggestedFrameworks:
                        aiResult.suggestedFrameworks?.length > 0
                          ? aiResult.suggestedFrameworks
                          : msg.analysis?.suggestedFrameworks ?? [],
                    },
                  }
                : msg,
            ),
          )
        },
      },
    )
  }

  const lastMessage = messages[messages.length - 1]
  const crisis = lastMessage?.crisis
  const isHighCrisis = crisis?.severity === 'high'
  const isMediumCrisis = crisis?.severity === 'medium'

  return (
    <div className="relative">
      <style>{`
        @keyframes ed-rise {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ed-fade {
          from { opacity: 0; } to { opacity: 1; }
        }
        @keyframes ed-msg-in {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .ed-rise  { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade  { animation: ed-fade 0.6s ease-out both; }
        .ed-msg   { animation: ed-msg-in 0.35s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
      `}</style>

      <div className="mx-auto flex max-w-4xl flex-col" style={{ minHeight: 'calc(100vh - 12rem)' }}>
        {/* ─── Editorial header ─── */}
        <section className="ed-rise pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <div className="mb-2 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
                <span className="h-px w-6 bg-slate-400" />
                <span>Trợ lý AI · CBT</span>
              </div>
              <h1
                className="text-[40px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Trò chuyện với
                <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
                  {' '}
                  AI
                </em>
                .
              </h1>
              <p className="mt-3 text-[14px] text-slate-500">
                Chia sẻ cảm xúc, nhận gợi ý CBT framework phù hợp.
              </p>
            </div>

            {/* Counselor shortcut */}
            {dashboardData?.counselor && (
              <div className="flex items-center gap-3">
                <span className="text-right text-[12px] text-slate-500">
                  Cần nói chuyện với người thật?
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={openCounselorChat}
                  disabled={createThread.isPending}
                  data-testid="open-tvv-chat-button"
                >
                  {myThread ? 'Mở chat' : 'Bắt đầu chat'}
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* ─── Crisis banner: high (hard block) ─── */}
        {isHighCrisis && (
          <section
            className="ed-fade mb-6 border-l-4 border-rose-600 bg-rose-50/70 p-5"
          >
            <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-rose-700">
              Hotline
            </div>
            <p
              className="mt-2 text-[20px] font-medium leading-snug text-rose-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Mình nhận thấy bạn đang gặp khó khăn nghiêm trọng. Vui lòng liên hệ
              đường dây khẩn cấp.
            </p>
            <pre className="mt-3 whitespace-pre-wrap border-l-2 border-rose-300 bg-white/60 px-4 py-3 font-mono text-[12px] leading-relaxed text-rose-800">
              {formatHotlineMessage(crisis?.hotlines || crisisData?.hotlines || [])}
            </pre>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/client/crisis-support">
                <Button variant="destructive" size="sm">
                  Tạo Safety Plan
                </Button>
              </Link>
            </div>
          </section>
        )}

        {/* ─── Crisis banner: medium (gentle) ─── */}
        {isMediumCrisis && !isHighCrisis && (
          <section
            className="ed-fade mb-6 border-l-4 border-amber-500 bg-amber-50/70 p-4"
          >
            <p className="text-[14px] leading-relaxed text-amber-900">
              <strong>Mình nhận thấy bạn đang trong giai đoạn khó khăn.</strong>{' '}
              Nếu không an toàn, hãy gọi{' '}
              <a href="tel:1900" className="font-bold underline underline-offset-2">1900 1533</a>{' '}
              (tâm lý).{' '}
              <Link to="/client/crisis-support" className="ml-1 font-semibold underline underline-offset-2">
                Safety Plan
              </Link>
            </p>
          </section>
        )}

        {/* ─── Message list ─── */}
        <section
          ref={scrollRef}
          className="ed-fade flex-1 space-y-5 overflow-y-auto py-6"
          data-testid="ai-chat-message-list"
          style={{ animationDelay: '120ms' }}
        >
          {messages.map((m) => (
            <Message key={m.id} message={m} />
          ))}
        </section>

        {/* ─── Input bar (editorial underline) ─── */}
        <section
          className="ed-fade border-t border-slate-300 pt-5"
          style={{ animationDelay: '180ms' }}
        >
          {isHighCrisis ? (
            <p className="py-2 text-center text-[13px] text-rose-700">
              Vui lòng gọi 115 hoặc liên hệ hotline để được hỗ trợ ngay.
            </p>
          ) : (
            <div className="flex items-end gap-3">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhập tin nhắn… (Enter để gửi, Shift+Enter xuống dòng)"
                rows={1}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send()
                  }
                }}
                className="flex-1 resize-none border-0 border-b-2 border-slate-200 bg-transparent px-0 py-2 text-[16px] leading-relaxed text-slate-900 placeholder:text-slate-300 focus:border-slate-900 focus:outline-none focus:ring-0"
                style={{ fontFamily: 'var(--font-serif)' }}
              />
              <button
                type="button"
                onClick={send}
                disabled={!input.trim()}
                className="group flex h-10 w-10 shrink-0 items-center justify-center border border-slate-900 text-slate-900 transition hover:bg-slate-900 hover:text-white disabled:border-slate-200 disabled:text-slate-200"
                aria-label="Gửi"
              >
                <svg viewBox="0 0 16 16" className="h-4 w-4 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </button>
            </div>
          )}
          <p className="mt-3 text-[10px] uppercase tracking-[0.16em] text-slate-400">
            AI tự động phát hiện dấu hiệu khủng hoảng và hiển thị hỗ trợ phù hợp.
          </p>
        </section>
      </div>
    </div>
  )
}

/* ──────────── Message bubble ──────────── */
function Message({ message }) {
  const { sender, text, analysis } = message
  const isUser = sender === 'user'

  return (
    <div className={`ed-msg flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
          isUser ? 'bg-slate-900 text-white' : 'bg-brand-100 text-brand-700'
        }`}
      >
        {isUser ? 'B' : 'AI'}
      </div>

      {/* Bubble */}
      <div className={`max-w-[80%] ${isUser ? 'text-right' : 'text-left'}`}>
        <div
          className={`inline-block px-4 py-2.5 text-[15px] leading-relaxed ${
            isUser
              ? 'border border-slate-900 bg-white text-slate-900'
              : 'border-l-2 border-brand-600/60 bg-white text-slate-900'
          }`}
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {text}
        </div>

        {/* Analysis metadata */}
        {analysis && !isUser && (
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[11px] text-slate-500">
            {analysis.sentiment && (
              <span>
                <span className="uppercase tracking-[0.14em] text-slate-400">Cảm xúc</span>{' '}
                <span className="text-slate-700">{analysis.sentiment}</span>
              </span>
            )}
            {analysis.distortions?.length > 0 && (
              <span>
                <span className="uppercase tracking-[0.14em] text-slate-400">Lệch lạc</span>{' '}
                <span className="text-slate-700">{analysis.distortions.join(', ')}</span>
              </span>
            )}
            {analysis.suggestedFrameworks?.length > 0 && (
              <span>
                <span className="uppercase tracking-[0.14em] text-slate-400">Gợi ý</span>{' '}
                <span className="text-slate-700">{analysis.suggestedFrameworks.join(', ')}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
