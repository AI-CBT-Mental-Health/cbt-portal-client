import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui'
import { useAiChatAnalyze, useAiCrisisDetect } from '@/features/ai/data/useAi'
import { useChatThreads, useCreateThread } from '@/features/chat/data/useChatSocket'
import { analyzeChatMessage } from '@/features/chat/domain/analyzer'
import { detectCrisis, formatHotlineMessage } from '@/features/chat/domain/crisisDetector'
import { ChatBubble } from '@/features/chat/ui/ChatBubble'
import { ChatComposer } from '@/features/chat/ui/ChatComposer'
import { useDetectCrisis } from '@/features/clinical/data/useClinical'
import { useCrisisResources } from '@/features/crisis/data/useCrisisResources'
import { toTelHref } from '@/features/crisis/domain/safetyPlan'
import { useClientDashboard } from '@/features/dashboard/data/useDashboard'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

/**
 * @file ClientChatPage — chat với AI analyzer + realtime crisis detection.
 *
 * Nhân vật chính: cuộc trò chuyện. Bong bóng kiểu iOS Messages, ô nhập dạng
 * viên thuốc với nút gửi tròn. Khi phát hiện khủng hoảng, hotline được đẩy lên
 * đầu và khoá ô nhập (mức cao).
 */
export function ClientChatPage() {
  const [messages, setMessages] = useState([
    {
      id: 'greeting',
      sender: 'ai',
      text: 'Chào bạn! Mình ở đây để lắng nghe. Bạn muốn chia sẻ điều gì hôm nay?',
      pending: false,
    },
  ])
  const [input, setInput] = useState('')
  const { data: crisisData } = useCrisisResources()
  const detectCrisisMutation = useDetectCrisis()
  const aiCrisisMutation = useAiCrisisDetect()
  const aiChatMutation = useAiChatAnalyze()

  const navigate = useNavigate()
  const { data: dashboardData } = useClientDashboard()
  const { threads: chatData } = useChatThreads()
  const createThread = useCreateThread()
  const myThread = (chatData || [])[0] || null
  const openCounselorChat = () => {
    // Phase 11: mở hộp thư chat (split-view) thay vì navigate thẳng tới
    // 1 thread. Client có thể có nhiều thread với nhiều bác sĩ.
    if (!myThread && dashboardData?.counselor?.id) {
      // Chưa có thread với assigned counselor → tạo trước rồi mở inbox
      createThread.mutate(
        { counselorId: dashboardData.counselor.id },
        { onSuccess: () => navigate('/client/chat') },
      )
      return
    }
    navigate('/client/chat')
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
    // Tính sentiment/distortions/frameworks LOCAL để hiển thị ngay (chỉ là
    // gợi ý CBT, không phải AI reply thật). Reply thật phải đợi BE LLM.
    const localAnalysis = analyzeChatMessage(text)
    const localCrisis = detectCrisis(text, {
      hotlines: crisisData?.hotlines,
      location: '',
    })
    const userMsg = { id: Date.now(), sender: 'user', text }
    // KHÔNG set text ngay - hiển thị "Đang phân tích…" cho tới khi LLM response.
    // Trước đây gán `text: localAnalysis.aiReply` (hardcoded mock) tạo cảm giác
    // spam vì mỗi tin nhắn đều hiển thị ngay text giống hệt nhau.
    const aiMsg = {
      id: Date.now() + 1,
      sender: 'ai',
      text: '',
      pending: true,
      analysis: localAnalysis,
      crisis: localCrisis,
    }
    setMessages((m) => [...m, userMsg, aiMsg])
    setInput('')

    // Keyword crisis detector (đồng bộ, hiển thị ngay)
    detectCrisisMutation.mutate(
      { text },
      {
        onSuccess: (serverResult) => {
          if (!serverResult) return
          setMessages((m) =>
            m.map((msg) => (msg.id === aiMsg.id ? { ...msg, crisis: serverResult } : msg)),
          )
        },
      },
    )

    // AI semantic crisis (chạy nền)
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

    // LLM empathic reply (BE /ai/chat/analyze) - thay thế pending text
    // Khi response về, set `pending: false` và cập nhật text + analysis.
    // Khi fail/timeout, dùng fallback text từ local sentiment analyzer
    // (KHÔNG dùng mock text spam - chỉ 1 fallback duy nhất khi BE không trả lời).
    aiChatMutation.mutate(
      {
        text,
        history: messages
          .slice(-5)
          .map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text })),
      },
      {
        onSuccess: (aiResult) => {
          if (!aiResult?.empathicReply) {
            // LLM không trả lời (null result) - giữ text pending = '' và đánh
            // dấu failed để Message component hiển thị "AI chưa phản hồi".
            setMessages((m) =>
              m.map((msg) =>
                msg.id === aiMsg.id ? { ...msg, pending: false, failed: true } : msg,
              ),
            )
            return
          }
          setMessages((m) =>
            m.map((msg) =>
              msg.id === aiMsg.id
                ? {
                    ...msg,
                    text: aiResult.empathicReply,
                    pending: false,
                    failed: false,
                    analysis: {
                      ...msg.analysis,
                      distortions: Array.from(
                        new Set([
                          ...(msg.analysis?.distortions ?? []),
                          ...(aiResult.distortions ?? []),
                        ]),
                      ),
                      suggestedFrameworks:
                        aiResult.suggestedFrameworks?.length > 0
                          ? aiResult.suggestedFrameworks
                          : (msg.analysis?.suggestedFrameworks ?? []),
                    },
                  }
                : msg,
            ),
          )
        },
        onError: () => {
          setMessages((m) =>
            m.map((msg) => (msg.id === aiMsg.id ? { ...msg, pending: false, failed: true } : msg)),
          )
        },
      },
    )
  }

  const lastMessage = messages[messages.length - 1]
  const crisis = lastMessage?.crisis
  const isHighCrisis = crisis?.severity === 'high'
  const isMediumCrisis = crisis?.severity === 'medium'

  const hotlines = crisis?.hotlines || crisisData?.hotlines || []

  return (
    /**
     * Root cần `flex h-full min-h-0 flex-col` để khung chat chiếm đúng chiều
     * cao khung viewport (DashboardShell đã set `main` là `flex-1 min-h-0`).
     * Thiếu `min-h-0` → flex item không co lại được → khung chat bị đẩy dài
     * và cả trang cuộn thay vì chỉ vùng messages cuộn.
     */
    <div className="relative flex h-full min-h-0 flex-col">
      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden">
        <div className="flex shrink-0 flex-wrap items-end justify-between gap-3 pb-4">
          <ClientPageHeader
            title="Trò chuyện với AI"
            description="Chia sẻ cảm xúc, nhận gợi ý CBT phù hợp."
          />
          {dashboardData?.counselor ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-500">Cần nói chuyện với người thật?</span>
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
          ) : null}
        </div>

        {isHighCrisis ? (
          <section
            className="cbt-surface ed-fade mb-4 shrink-0 bg-rose-50 p-5"
            role="alert"
            aria-label="Hỗ trợ khẩn cấp"
          >
            <p className="text-sm font-semibold text-rose-700">Hotline</p>
            <p className="mt-1 text-xl font-semibold leading-snug text-rose-900">
              Mình nhận thấy bạn đang gặp khó khăn nghiêm trọng. Vui lòng liên hệ đường dây khẩn
              cấp.
            </p>
            <pre className="mt-3 whitespace-pre-wrap rounded-2xl bg-white/70 px-4 py-3 font-mono text-xs leading-relaxed text-rose-800">
              {formatHotlineMessage(hotlines)}
            </pre>
            <Link to="/client/crisis-support" className="mt-4 inline-block">
              <Button variant="destructive" size="sm">
                Tạo Safety Plan
              </Button>
            </Link>
          </section>
        ) : null}

        {isMediumCrisis && !isHighCrisis ? (
          <section className="cbt-surface ed-fade mb-4 shrink-0 bg-amber-50 p-4" role="status">
            <p className="text-sm leading-relaxed text-amber-900">
              <strong>Mình nhận thấy bạn đang trong giai đoạn khó khăn.</strong> Nếu không an toàn,
              hãy gọi{' '}
              <a href={toTelHref('19001533')} className="font-bold underline underline-offset-2">
                1900 1533
              </a>{' '}
              (tâm lý).{' '}
              <Link
                to="/client/crisis-support"
                className="font-semibold underline underline-offset-2"
              >
                Safety Plan
              </Link>
            </p>
          </section>
        ) : null}

        {/*
          `role="list"` + `role="listitem"`: Tailwind v4 preflight bỏ
          list-style nên Safari không còn coi <ol> là danh sách; role tường
          minh khôi phục ngữ nghĩa đó.
        */}
        <section
          ref={scrollRef}
          className="ed-fade min-h-0 flex-1 space-y-2 overflow-y-auto px-1 py-4"
          data-testid="ai-chat-message-list"
          role="list"
          aria-label="Tin nhắn trò chuyện"
        >
          {messages.map((m) => (
            <ChatBubble key={m.id} message={m} />
          ))}
        </section>

        <section className="shrink-0 pt-3">
          {isHighCrisis ? (
            <p className="py-2 text-center text-sm text-rose-700">
              Vui lòng gọi 115 hoặc liên hệ hotline để được hỗ trợ ngay.
            </p>
          ) : (
            <ChatComposer value={input} onChange={setInput} onSend={send} />
          )}
          <p className="mt-3 text-center text-xs text-slate-500">
            AI tự động phát hiện dấu hiệu khủng hoảng và hiển thị hỗ trợ phù hợp.
          </p>
        </section>
      </div>
    </div>
  )
}
