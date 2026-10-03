import { useState } from 'react'

import { Badge, Button, Card, CardContent, Textarea } from '@/components/ui'
import { analyzeChatMessage } from '@/features/chat/domain/analyzer'
import { detectCrisis } from '@/features/chat/domain/crisisDetector'
import { CrisisBanner } from '@/features/chat/ui/CrisisBanner'

/**
 * @file ClientChatPage — chat với AI analyzer.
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
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Chat với AI</h1>
      <p className="text-[var(--color-muted)]">Chia sẻ cảm xúc, nhận gợi ý CBT framework phù hợp</p>

      {showCrisis && lastMessage?.crisis && (
        <CrisisBanner severity={lastMessage.crisis.severity} />
      )}

      <Card>
        <CardContent className="space-y-3 p-5">
          {messages.map((m) => (
            <div key={m.id} className={'flex ' + (m.sender === 'user' ? 'justify-end' : 'justify-start')}>
              <div
                className={
                  'max-w-[80%] rounded-lg p-3 text-sm ' +
                  (m.sender === 'user' ? 'bg-[var(--color-brand-600)] text-white' : 'bg-[var(--color-surface-2)]')
                }
              >
                <div>{m.text}</div>
                {m.analysis && (
                  <div className="mt-2 space-y-1 border-t border-black/10 pt-2 text-xs">
                    <Badge variant="info">{m.analysis.sentiment}</Badge>
                    {m.analysis.dominant && <Badge variant="brand">{m.analysis.dominant}</Badge>}
                    {m.analysis.distortions.length > 0 && (
                      <div>📌 {m.analysis.distortions.join(', ')}</div>
                    )}
                    {m.analysis.suggestedFrameworks.length > 0 && (
                      <div>💡 {m.analysis.suggestedFrameworks.join(', ')}</div>
                    )}
                  </div>
                )}
              </div>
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
              placeholder="Nhập tin nhắn..."
              rows={2}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
            />
            <Button variant="brand" onClick={send}>
              Gửi
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}