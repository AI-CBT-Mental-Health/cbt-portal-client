import { useState } from 'react'
import { Bot, Send, User as UserIcon } from 'lucide-react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  SectionHeading,
  Textarea,
} from '@/components/ui'
import { analyzeChatMessage } from '@/features/chat/domain/analyzer'
import { detectCrisis } from '@/features/chat/domain/crisisDetector'
import { CrisisBanner } from '@/features/chat/ui/CrisisBanner'

/**
 * @file ClientChatPage — chat với AI analyzer (design soul).
 */
export function ClientChatPage() {
  const [messages, setMessages] = useState([
    { id: 1, sender: 'ai', text: 'Chào bạn! Mình ở đây để lắng nghe. Bạn muốn chia sẻ điều gì hôm nay?' },
  ])
  const [input, setInput] = useState('')

  const send = () => {
    if (!input.trim()) return
    const text = input.trim()
    const crisis = detectCrisis(text)
    const analysis = analyzeChatMessage(text)
    const userMsg = { id: Date.now(), sender: 'user', text }
    const aiMsg = { id: Date.now() + 1, sender: 'ai', text: analysis.aiReply, analysis, crisis }
    setMessages((m) => [...m, userMsg, aiMsg])
    setInput('')
  }

  const lastMessage = messages[messages.length - 1]
  const showCrisis = lastMessage?.crisis?.severity === 'high' || lastMessage?.crisis?.severity === 'medium'

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Trợ lý AI</h6>
        <h4>Chat với <em>AI CBT</em></h4>
        <p>Chia sẻ cảm xúc, nhận gợi ý CBT framework phù hợp.</p>
      </div>

      {showCrisis && lastMessage?.crisis && (
        <CrisisBanner severity={lastMessage.crisis.severity} />
      )}

      <Card>
        <CardContent className="space-y-3 p-6">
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
                      <div className="text-[var(--color-muted)]">💡 {m.analysis.suggestedFrameworks.join(', ')}</div>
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
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-3">
          <div className="flex gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập tin nhắn... (Enter để gửi, Shift+Enter xuống dòng)"
              rows={2}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
            />
            <Button variant="brand" onClick={send} className="h-auto">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
