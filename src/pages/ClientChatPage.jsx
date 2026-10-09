import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  MessageCircle,
  Phone,
  Send,
  ShieldAlert,
  Sparkles,
  User as UserIcon,
} from 'lucide-react'

import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  SectionHeading,
  Textarea,
} from '@/components/ui'
import { analyzeChatMessage } from '@/features/chat/domain/analyzer'
import { detectCrisis, formatHotlineMessage } from '@/features/chat/domain/crisisDetector'
import { useDetectCrisis } from '@/features/clinical/data/useClinical'
import { useCrisisResources } from '@/features/crisis/data/useCrisisResources'
import { useAiChatAnalyze, useAiCrisisDetect } from '@/features/ai/data/useAi'
import { useChatThreads, useCreateThread } from '@/features/chat/data/useChatSocket'
import { useClientDashboard } from '@/features/dashboard/data/useDashboard'

/**
 * @file ClientChatPage — chat với AI analyzer + realtime crisis detection.
 * Khi detect high severity → hiển thị hotline + link tới /client/crisis-support.
 *
 * Luồng an toàn 2 lớp:
 *  1. `detectCrisis` chạy ngay trong trình duyệt để hiện cảnh báo tức thời —
 *     chờ round-trip thì bệnh nhân đã đọc xong tin nhắn của mình.
 *  2. `useDetectCrisis` gửi **cùng nội dung** lên `POST /crisis/detect` để
 *     server ghi audit trail khi severity >= medium. Không có bước 2 thì các
 *     ca khủng hoảng chỉ tồn tại trong RAM của tab và mất khi bệnh nhân đóng
 *     trình duyệt — không ai biết để can thiệp.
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
  // Phase 10: TVV inbox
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

  const send = () => {
    if (!input.trim()) return
    const text = input.trim()
    const crisis = detectCrisis(text, { hotlines: crisisData?.hotlines, location: '' })
    const analysis = analyzeChatMessage(text)
    const userMsg = { id: Date.now(), sender: 'user', text }
    const aiMsg = { id: Date.now() + 1, sender: 'ai', text: analysis.aiReply, analysis, crisis }
    setMessages((m) => [...m, userMsg, aiMsg])
    setInput('')

    // Không chặn giao diện chờ server. Khi trả về, nếu server nghiêm trọng hơn
    // bản local (từ điển khóa tiếng Việt) thì thay thế kết quả để banner
    // phản ánh đúng điều đã ghi nhận.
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

    // Lớp AI thật (kimi-k3 qua Vilao): nếu LLM phát hiện crisis nghiêm trọng
    // hơn keyword detector (ví dụ: diễn đạt gián tiếp) → escalate banner.
    // Nếu fail/timeout → im lặng, không hiện false negative.
    aiCrisisMutation.mutate(
      { text },
      {
        onSuccess: (aiResult) => {
          if (!aiResult) return
          // Severity cao hơn keyword → override. Thấp hơn → không đổi.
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

    // LLM chat analyzer: cải thiện empathic reply + distortions nếu có.
    aiChatMutation.mutate(
      { text, history: messages.slice(-5).map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text })) },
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
                      // Merge distortions từ LLM (nếu có) — union với keyword.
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
    <div className="space-y-6">
      {/* Phase 10: TVV inbox shortcut — luôn hiển thị khi có counselor */}
      {dashboardData?.counselor && (
        <Card>
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-eduwell text-white shadow-glow-brand">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">Chat với tham vấn viên</h3>
                <p className="text-xs text-[var(--color-muted)]">
                  Tin nhắn mã hoá đầu cuối với {dashboardData.counselor.fullName}.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="brand"
              onClick={openCounselorChat}
              disabled={createThread.isPending}
              className="gap-1.5"
              data-testid="open-tvv-chat-button"
            >
              {myThread ? 'Mở cuộc trò chuyện' : 'Bắt đầu chat'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="cbt-section-heading" data-divider="true">
        <h6>Trợ lý AI</h6>
        <h4>Chat với <em>AI CBT</em></h4>
        <p>Chia sẻ cảm xúc, nhận gợi ý CBT framework phù hợp.</p>
      </div>

      {/* High crisis hard-block banner */}
      {isHighCrisis && (
        <Alert variant="crisis">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-6 w-6 shrink-0 animate-pulse" />
              <div className="flex-1">
                <strong className="text-base">Phát hiện dấu hiệu khủng hoảng nghiêm trọng.</strong>
                <p className="mt-1 text-sm">
                  Bạn đang gặp khó khăn nghiêm trọng. Vui lòng liên hệ hỗ trợ ngay lập tức.
                </p>
              </div>
            </div>
            <div className="rounded-lg border border-red-300 bg-white p-3 text-sm">
              <strong className="text-red-900">📞 Đường dây khẩn cấp:</strong>
              <pre className="mt-1 whitespace-pre-wrap font-mono text-xs text-red-800">
                {formatHotlineMessage(crisis?.hotlines || crisisData?.hotlines || [])}
              </pre>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/client/crisis-support" className="flex-1">
                <Button variant="destructive" size="lg" className="w-full">
                  <Phone className="h-4 w-4" /> Tạo Safety Plan ngay
                </Button>
              </Link>
            </div>
          </div>
        </Alert>
      )}

      {/* Medium crisis gentle warning */}
      {isMediumCrisis && (
        <Alert variant="warning">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <div className="flex-1">
              <strong>Mình nhận thấy bạn đang trong giai đoạn khó khăn.</strong>
              <p className="mt-1 text-sm">
                Nếu bạn cảm thấy không an toàn, vui lòng liên hệ hotline tâm lý:{' '}
                <a href="tel:1900" className="font-bold text-amber-900">
                  1900 1533
                </a>
              </p>
            </div>
            <Link to="/client/crisis-support">
              <Button variant="outline" size="sm">
                Safety Plan
              </Button>
            </Link>
          </div>
        </Alert>
      )}

      <Card>
        <CardContent className="p-0">
          {/* Phase 10 (Bug 3): message list phải là scroll view cố định
              chiều cao, KHÔNG để trang phình theo số lượng message. Inner
              container max-h-[60vh] overflow-y-auto, input bar dính đáy. */}
          <div
            className="max-h-[60vh] min-h-[280px] space-y-3 overflow-y-auto p-6"
            data-testid="ai-chat-message-list"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-2 ${m.sender === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in-up`}
              >
              {m.sender === 'ai' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-eduwell text-white shadow-glow-brand">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl p-3 text-sm shadow-sm ${
                  m.sender === 'user'
                    ? 'rounded-tr-sm bg-eduwell text-white'
                    : 'rounded-tl-sm bg-[var(--color-surface-2)] text-[var(--color-text)]'
                }`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>
                {m.analysis && (
                  <div className="mt-3 space-y-1.5 border-t border-black/10 pt-2 text-xs">
                    <div className="flex flex-wrap gap-1">
                      <Badge variant="info">{m.analysis.sentiment}</Badge>
                      {m.analysis.dominant && <Badge variant="brand">{m.analysis.dominant}</Badge>}
                    </div>
                    {m.analysis.distortions.length > 0 && (
                      <div className="text-[var(--color-muted)]">📌 {m.analysis.distortions.join(', ')}</div>
                    )}
                    {m.analysis.suggestedFrameworks.length > 0 && (
                      <div className="text-[var(--color-muted)]">
                        💡 {m.analysis.suggestedFrameworks.join(', ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
              {m.sender === 'user' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  <UserIcon className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-3">
          <div className="flex gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isHighCrisis
                  ? 'Vui lòng gọi 115 hoặc liên hệ hotline để được hỗ trợ ngay'
                  : 'Nhập tin nhắn... (Enter để gửi, Shift+Enter xuống dòng)'
              }
              rows={2}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !isHighCrisis) {
                  e.preventDefault()
                  send()
                }
              }}
            />
            <Button
              variant="brand"
              onClick={send}
              className="h-auto"
              disabled={isHighCrisis}
              title={isHighCrisis ? 'Tạm khóa — vui lòng liên hệ hotline' : 'Gửi'}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="mt-2 text-[10px] text-[var(--color-muted)]">
            <Sparkles className="inline h-3 w-3" /> AI tự động phát hiện dấu hiệu khủng hoảng và hiển thị hỗ trợ phù hợp.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}