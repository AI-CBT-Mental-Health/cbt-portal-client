import { useParams } from 'react-router-dom'


import { useSendMessageMutation, useSessionQuery } from '../../data/sessionQueries'
import { AiSuggestionPanel } from '../components/AiSuggestionPanel'
import { ChatComposer } from '../components/ChatComposer'
import { ChatMessage } from '../components/ChatMessage'
import { SessionHeader } from '../components/SessionHeader'

import { LoadingScreen } from '@/shared/components/LoadingScreen'

/**
 * Pattern: page = compose components + gọi queries/mutations từ sessionQueries.js.
 * KHÔNG gọi trực tiếp httpClient ở đây.
 */
export default function SessionRoomPage() {
  const { sessionId } = useParams()
  const { data: session, isLoading, error } = useSessionQuery(sessionId)
  const sendMessage = useSendMessageMutation(sessionId)

  if (isLoading) return <LoadingScreen />
  if (error) return <div className="text-destructive">Lỗi: {error.message}</div>
  if (!session) return null

  return (
    <div>
      <SessionHeader session={session} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="flex h-[60vh] flex-col rounded-lg border bg-card">
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {session.messages.length === 0 && (
                <p className="text-center text-sm text-muted-foreground">
                  Hãy bắt đầu chia sẻ suy nghĩ của bạn.
                </p>
              )}
              {session.messages.map((m) => (
                <ChatMessage key={m.id} message={m} />
              ))}
            </div>
            <ChatComposer
              onSend={(content) => sendMessage.mutate({ id: sessionId, content })}
              disabled={sendMessage.isPending}
            />
          </div>
        </div>

        <div className="lg:col-span-1">
          <AiSuggestionPanel sessionId={sessionId} />
        </div>
      </div>
    </div>
  )
}
